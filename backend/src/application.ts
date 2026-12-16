import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import authRoutes from "./routes/auth.ts";
import userRoutes from "./routes/user.ts";
import discounterRoutes from "./routes/discounter.ts";
import productRoutes from "./routes/product.ts";
import warningRoutes from "./routes/warning.ts";
import householdRoutes from "./routes/household.ts";
import inventoryRoutes from "./routes/inventory.ts";
import shoppingListRoutes from "./routes/shopping_list.ts";

export function createApp() {
    const app = express();
    const production = process.env.NODE_ENV === "production";
    app.disable("x-powered-by");
    app.use(express.json());
    app.use(cookieParser());

    // Production serves both UI and API on one origin; CORS is only needed
    // for the separate Vite development server.
    if (!production) {
        app.use(cors({
            origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
            credentials: true,
        }));
    }

    const api = express.Router();
    api.get("/", (_req, res) => res.json({ msg: "API up and running" }));
    api.get("/health", (_req, res) => res.json({ status: "ok" }));
    api.use("/auth", authRoutes);
    api.use("/user", userRoutes);
    api.use("/discounter", discounterRoutes);
    api.use("/product/warning", warningRoutes);
    api.use("/product", productRoutes);
    api.use("/household", householdRoutes);
    api.use("/inventory", inventoryRoutes);
    api.use("/shopping_list", shoppingListRoutes);
    api.use((_req, res) => res.status(404).json({ error: "API endpoint not found" }));
    app.use("/api", api);

    if (production) {
        const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");
        const indexFile = resolve(frontendDir, "index.html");
        if (!existsSync(indexFile)) {
            throw new Error("Frontend build missing. Run the frontend build before starting production.");
        }
        app.use(express.static(frontendDir));
        app.get("/{*splat}", (req, res, next) => {
            // Missing assets must return 404, never an HTML document as JS/CSS.
            if (!req.accepts("html") || req.path.includes(".")) return next();
            return res.sendFile(indexFile);
        });
    } else {
        // Preserve the existing localhost:3000 API URLs used during development.
        app.use("/", api);
    }

    return app;
}
