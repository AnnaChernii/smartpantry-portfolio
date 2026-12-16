import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import {  createWarning, collectWarnings, setWarningData, deleteWarning } from "../controllers/warning.ts";

const router = Router();

router.get( "/:id", requireAuth, collectWarnings);
router.post( "", requireAuth, createWarning);
router.patch( "/:id", requireAuth, setWarningData);
router.delete( "/:id", requireAuth, deleteWarning);

export default router;
