import { Router } from "express";

import { requireAuth } from "../middleware/requireAuth";
import { createProduct, getProductData, getProducts, setProductData, deleteProduct } from "../controllers/product.ts";

const router = Router();

router.post("/", requireAuth, createProduct);
router.get( "/:id", requireAuth, getProductData);
router.get( "/", requireAuth, getProducts);
router.put( "/:id", requireAuth, setProductData);
router.delete("/:id", requireAuth, deleteProduct);




export default router;
