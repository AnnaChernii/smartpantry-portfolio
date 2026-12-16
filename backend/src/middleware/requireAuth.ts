import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import type { ErrorResponse } from "../types";

const JWT_ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_TOKEN_SECRET;
if (!JWT_ACCESS_TOKEN_SECRET) {
  console.error("JWT_ACCESS_TOKEN_SECRET must be configured");
  process.exit(1);
}

// Makes the authenticated user available on every Express request object.
// Optional because only routes behind requireAuth have it populated.
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; name: string };
    }
  }
}

/**
 * Route guard: requires a valid access token in the
 * `Authorization: Bearer <token>` header. On success it attaches `req.user`
 * and calls next(); otherwise it responds 401 and the handler never runs.
 */
export function requireAuth(
  req: Request,
  res: Response<ErrorResponse>,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const token = header.slice("Bearer ".length);
  //console.log( 'Token: <' + token + '>');
  

  try {
    const payload = jwt.verify(token, JWT_ACCESS_TOKEN_SECRET!);
    //console.log( {payload});
    
    // A token we issued is always an object with a `sub` claim.
    if (typeof payload === "string" || !payload.sub) {
      return res.status(401).json({ error: "Invalid token" });
    }
    req.user = { id: payload.sub, name: payload.name };
    next();
  } catch {
    // Signature invalid or token expired.
    return res.status(401).json({ error: "Invalid token" });
  }
}
