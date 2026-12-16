import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { getDiscounterData, getDiscounters } from "../controllers/discounter.ts";

const router = Router();

router.get( "/:id", requireAuth, getDiscounterData);
router.get( "/", requireAuth, getDiscounters);
// Global store management is not exposed without administrative permissions.

export default router;
