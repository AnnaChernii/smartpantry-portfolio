import type { Request, Response } from "express";

import { Product, Warning } from "../models";

import type { IdResponse, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";

import { siebenTage } from "../consts.ts";

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
} from "sequelize";

type ProductBody = 
    { 
    name: string
    kind: string
    GTIN: string | null
    producer: string | null
    alcohol: boolean
    vegetarian: boolean
    vegan: boolean
    welfare_tier: number | null
    unit: string
    last_update: Date  | null } ;

const ProductSchema = z.object({
    name: z.string().nonempty(),
    kind: z.string().nonempty(),
    GTIN: z.optional( z.string().length(14)),
    producer: z.optional( z.string()),
    alcohol: z.boolean(),
    vegetarian: z.boolean(),
    vegan: z.boolean(),
    welfare_tier: z.optional(z.int().min(1).max(5)),
    unit: z.string().nonempty(),
    last_update: z.optional(z.string().regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Date has to be of shape YYYY-MM-DD."))    
})

type WarningData = {
    Data: Warning
    new: boolean
}

type ProductData = {
    Data: Product
    Warnings: WarningData[]
}

// Neues Product anlegen
// POST ProductBody
export async function createProduct(
  req: Request< {}, IdResponse | ErrorResponse, ProductBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const validatedBody = ProductSchema.parse( req.body);
        const d = await Product.create( validatedBody);        
        return res.status(HttpStatus.HTTP_OK).json( {id: d.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Product data",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof UniqueConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["unique_constraint"],
                    "field": [err.errors?.[0]?.path!],
                    "message": [err.errors?.[0]?.message!]
                }
            });            
        }
        if (err instanceof DatabaseError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "message": [err.message]
                }
                });
        }        
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
}

// Productdaten liefern
// GET /:id
export async function getProductData(
  req: Request,
  res: Response<ProductData | ErrorResponse>,
) {
    try {
        const pId = Number( req.params.id);
        if( Number.isNaN( pId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const productData: Product | null = await Product.findByPk( pId);
        if( !productData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found"
            })
        }

        // @ts-ignore
        const wl: Warning[] = await productData.getWarnings({
            order: [[
                'createdAt', 'DESC' // Jüngste Warnung zuerst.
            ]]
        });
        const now = new Date();
        
        const wln = wl.map(
            (w:Warning) => { return({
                Data: w, 
                new: (now.getTime() - w.updatedAt.getTime()) < siebenTage
            })}
        );

        return res.status(HttpStatus.HTTP_OK).json({
            Data: productData,
            Warnings: wln
        });
    } catch (err) {
        if (err instanceof DatabaseError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "message": [err.message]
                }
                });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error" });        
    }
}    

// GET /all - Products
// GET all Products
export async function getProducts(
  req: Request,
  res: Response<ProductData[] | ErrorResponse>,
) {
    try {
        const products: Product[] = await Product.findAll();

        const now = new Date();
        const pl = await Promise.all(
            products.map(
                async (p:Product) => {
                    // @ts-ignore
                    const wl: Warning[] = await p.getWarnings({
                        order: [[
                            'createdAt', 'DESC' // Jüngste Warnung zuerst.
                        ]]
                    });
                    
                    const wln = wl.map(
                        (w:Warning) => { return({
                            Data: w, 
                            new: (now.getTime() - w.updatedAt.getTime()) < siebenTage
                        })}
                    );
                    return({
                        Data: p,
                        Warnings: wln
                    })
                }
            )
        )

        return res.status(HttpStatus.HTTP_OK).json( pl);
    } catch (err) {
        if (err instanceof DatabaseError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "message": [err.message]
                }
                });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error" });        
    }
}    

// Daten ändern 
// PUT /:id
export async function setProductData(
  req: Request< {id:string}, IdResponse | ErrorResponse, ProductBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const product: Product | null = await Product.findByPk( id);
        if( !product){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found"
            })
        }else{
            const validatedData = ProductSchema.parse( req.body);
            await product.update( validatedData);
        }        

        return res.status(HttpStatus.HTTP_OK).json( {id: product.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Product data",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof UniqueConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["unique_constraint"],
                    "field": [err.errors?.[0]?.path!],
                    "message": [err.errors?.[0]?.message!]
                }
            });            
        }
        if (err instanceof DatabaseError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "message": [err.message]
                }
            });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    

// Product löschen
// DEL /:id
export async function deleteProduct(
  req: Request,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const product: Product | null = await Product.findByPk( id);
        if( !product){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found"
            })
        }
        
        await product.destroy( );

        return res.status(HttpStatus.HTTP_OK).json( {id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Product data",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof ForeignKeyConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["foreign_key_constraint"],
                    "table": [err.table!],
                    "message": [err.message]
                }
            });
        }        
        if (err instanceof DatabaseError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "message": [err.message]
                }
            });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    
