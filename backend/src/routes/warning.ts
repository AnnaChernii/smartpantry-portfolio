import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { collectWarnings } from "../controllers/warning.ts";

const router = Router();

router.get( "/:id", requireAuth, collectWarnings);
// Warnings are collected from the feed, not manually edited by demo users.

export default router;
