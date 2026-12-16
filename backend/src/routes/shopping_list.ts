import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { createShopping_list, getShopping_listData, setProductData, delProduct, delShoppingList }
    from "../controllers/shopping_list.ts";

const router = Router();

router.post( "/", requireAuth, createShopping_list);
router.get( "/:id", requireAuth, getShopping_listData);
router.patch( "/:id", requireAuth, setProductData);
router.delete( "/:id/product", requireAuth, delProduct);
router.delete(  "/:id", requireAuth, delShoppingList);

export default router;
