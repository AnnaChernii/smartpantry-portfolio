import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { createDiscounter, getDiscounterData, getDiscounters, setDiscounterData, deleteDiscounter } from "../controllers/discounter.ts";

const router = Router();

router.post("/", requireAuth, createDiscounter);
router.get( "/:id", requireAuth, getDiscounterData);
router.get( "/", requireAuth, getDiscounters);
router.put( "/:id", requireAuth, setDiscounterData);
router.delete("/:id", requireAuth, deleteDiscounter);

export default router;
