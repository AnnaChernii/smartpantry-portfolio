import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { getUserData, getUserHouseholds, getUserShoppingLists, setUserData, setPwd, deleteUser } from "../controllers/user";

const router = Router();

router.get("/", requireAuth, getUserData);
router.get("/households", requireAuth, getUserHouseholds);
router.get("/shopping_lists", requireAuth, getUserShoppingLists);
router.put( "/", requireAuth, setUserData);
router.patch( "/pwd", requireAuth, setPwd);
router.delete("/", requireAuth, deleteUser);

export default router;
