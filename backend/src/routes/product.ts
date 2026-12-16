import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { createProduct, getProductData, getProducts } from "../controllers/product.ts";

const router = Router();

router.post("/", requireAuth, createProduct);
router.get( "/:id", requireAuth, getProductData);
router.get( "/", requireAuth, getProducts);
// Shared catalog edits/deletes require an admin/ownership model before exposure.




export default router;
