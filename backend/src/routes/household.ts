import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { createHousehold, getHouseholdData, setHouseholdData, deleteHousehold } from "../controllers/household.ts";

const router = Router();

router.post("/", requireAuth, createHousehold);
router.get( "/:id", requireAuth, getHouseholdData);
router.put( "/:id", requireAuth, setHouseholdData);
router.delete("/:id", requireAuth, deleteHousehold);

export default router;
