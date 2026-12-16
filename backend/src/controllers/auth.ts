import type { Request, Response } from "express";

import { User, Refresh_Token } from "../models";
import type { ErrorResponse } from "../types.ts"; 
import bcrypt from "bcrypt"; 
import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "crypto";
import { UniqueConstraintError } from "sequelize";

/**
 * Hashes a refresh token for storage. We store only the hash so a leaked
 * refresh_tokens table yields no usable tokens. A plain SHA-256 (not bcrypt)
 * is correct here: the JWT already carries ~256 bits of entropy so a fast
 * hash is uninvasively secure, the hash is deterministic so lookups stay an
 * indexed WHERE, and bcrypt would truncate the (>72-byte) JWT.
 */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const JWT_ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_TOKEN_SECRET;
if (!JWT_ACCESS_TOKEN_SECRET) {
  console.error("JWT_ACCESS_TOKEN_SECRET must be configured");
  process.exit(1);
}
const JWT_REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_TOKEN_SECRET;
if (!JWT_REFRESH_TOKEN_SECRET) {
  console.error("JWT_REFRESH_TOKEN_SECRET must be configured");
  process.exit(1);
}
// Refresh-token lifetime (seconds). Reused for the JWT expiry, the DB row's
// expiry, and the cookie maxAge so the three never drift apart.
const REFRESH_TOKEN_TTL_SEC = 30 * 24 * 60 * 60; // 30 days
const ACCESS_TOKEN_TTL_SEC = 2 * 60 * 60; // 2 hours

/** Signs a short-lived access token carrying the user's identity claims. */
function signAccessToken(user: User): string {
  return jwt.sign(
    { sub: user.id, name: user.name },
    JWT_ACCESS_TOKEN_SECRET!,
    {
      expiresIn: ACCESS_TOKEN_TTL_SEC,
    },
  );
}

/**
 * Signs a refresh token, persists it, and sets it as an httpOnly cookie.
 * Used on login and on every rotation.
 */
async function issueRefreshToken(userId: string, res: Response): Promise<void> {
  // jti is a per-token nonce: jwt's iat/exp are whole seconds, so without it
  // two tokens minted for the same user in the same second would be identical
  // (and hash identically), quietly defeating single-use rotation.
  const refreshToken = jwt.sign(
    { sub: userId, jti: randomUUID() },
    JWT_REFRESH_TOKEN_SECRET!,
    { expiresIn: REFRESH_TOKEN_TTL_SEC },
  );

  // Persist only the hash so it can be revoked (logout) and rotated (refresh)
  // without ever storing a usable token at rest.
  await Refresh_Token.create({
    userId,
    hashedToken: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1000),
  });

  // Deliver only as an httpOnly cookie — never readable by client-side JS,
  // which limits the damage from an XSS attack.
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    // Pin the path explicitly so every refreshToken cookie occupies the same
    // (name, domain, path) slot and overwrites the previous one instead of
    // coexisting as a second, shadowing cookie. logout's clearCookie must
    // mirror this path or deletion silently no-ops.
    path: "/",
    maxAge: REFRESH_TOKEN_TTL_SEC * 1000,
  });
}


type LoginBody = { name: string; password: string };
type LoginSuccess = { token: string; id: number };
type LoginResponse = LoginSuccess | ErrorResponse;

export async function login(
  req: Request<{}, LoginResponse, LoginBody>,
  res: Response<LoginResponse>,
) {
  try {
    const { name, password } = req.body;
    // Validate body
    if (!name || !password) {
      return res.status(400).json({ error: "Please provide username and password" });
    }

    // Look up user by name
    const user = await User.findOne({ where: { name } });
    // Return error if user not found
    if (!user) {
      return res.status(400).json({ error: "Login failed" });
    }
    // Compare password from body with saved hash from db
    const match = await bcrypt.compare(password, user.password);
    // Return error if password did not match
    if (!match) {
      return res.status(400).json({ error: "Login failed" });
    }
    const accessToken = signAccessToken(user);
    await issueRefreshToken(String( user.id), res);

    // The access token goes in the body for the client to hold in memory
    return res.status(200).json({ token: accessToken, id: user.id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}

type RegisterBody = { name: string; password: string };
// register auto-logs-in, so it returns the same session payload as login
type RegisterResponse = LoginSuccess | ErrorResponse;
const USERNAME_TAKEN_MESSAGE = "This username is already taken. Please choose another one.";

// POST /auth/register — creates a new user and immediately logs them in,
// returning the same token pair as /auth/login.
export async function register(
  req: Request<{}, RegisterResponse, RegisterBody>,
  res: Response<RegisterResponse>,
) {
  try {
    const { name, password } = req.body;
    // Validate body
    if (!name || !password) {
      return res.status(400).json({ error: "Please provide name and password" });
    }

    // Accounts are identified by username, not email.
    const existing = await User.findOne({ where: { name } });
    if (existing) {
      return res.status(409).json({ error: USERNAME_TAKEN_MESSAGE });
    }

    // Store only the bcrypt hash, never the raw password
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, password: hashedPassword });

    // Auto-login: issue the same access + refresh tokens as a normal login
    const accessToken = signAccessToken(user);
    await issueRefreshToken(String( user.id), res);

    return res.status(201).json({ token: accessToken, id: user.id });
  } catch (err) {
    // A unique-constraint violation means the name was registered between
    // the check above and the insert (a race) — treat it as a duplicate.
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ error: USERNAME_TAKEN_MESSAGE });
    }
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
type RefreshSuccess = { token: string; id: number };
type RefreshResponse = RefreshSuccess | ErrorResponse;

// POST /auth/refresh — exchanges a valid refresh-token cookie for a fresh
// access token AND a rotated refresh token. The presented token must still
// have a row in refresh_tokens; a missing row means it was already used or
// revoked. Each refresh token is therefore single-use.
export async function refresh(req: Request, res: Response<RefreshResponse>) {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // A missing row means the token was revoked. We store hashes, so look up
    // by the hash of the presented token.
    const stored = await Refresh_Token.findOne({
      where: { hashedToken: hashToken(refreshToken) },
    });
    if (!stored) {
      return res.status(401).json({ error: "Invalid refresh token" });
    }

    // Verify signature and expiry; drop the dead row if either fails.
    try {
      jwt.verify(refreshToken, JWT_REFRESH_TOKEN_SECRET!);
    } catch {
      await stored.destroy();
      return res.status(401).json({ error: "Invalid refresh token" });
    }

    const user = await User.findByPk(stored.userId);
    if (!user) {
      await stored.destroy();
      return res.status(401).json({ error: "Invalid refresh token" });
    }

    // Rotate: the presented refresh token is single-use. Delete its row first
    // so it can never be replayed, then issue a fresh one.
    await stored.destroy();
    await issueRefreshToken( String( user.id), res);

    return res.status(200).json({ token: signAccessToken(user), id: user.id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}


// POST /auth/logout — revokes the refresh token (deletes its row) and clears
// the cookie. Idempotent: succeeds even when no token is present.
export async function logout(req: Request, res: Response<{ msg: string } | { error: string }> ) {
  try {
    const refreshToken = req.cookies?.refreshToken;
    
    if (refreshToken) {
      await Refresh_Token.destroy({
        where: { hashedToken: hashToken(refreshToken) },
      });
    }
    // Must match the path used when the cookie was set, or the browser keeps it.
    res.clearCookie("refreshToken", { path: "/" });
    return res.status(200).json({ msg: "Logged out" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
