import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import {  getInventoryData,  setProductData, delProduct, getShoppingList, putShoppingList, collectWarnings } from "../controllers/inventory.ts";

const router = Router();

router.get( "/:id", requireAuth, getInventoryData);
router.patch( "/:id", requireAuth, setProductData);
router.delete( "/:id", requireAuth, delProduct);
router.post( "/:id/shopping_list", requireAuth, getShoppingList);
router.put(  "/:id/shopping_list", requireAuth, putShoppingList);
router.get( "/:id/warnings", requireAuth, collectWarnings);

export default router;
