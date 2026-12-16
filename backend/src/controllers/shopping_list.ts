import type { Request, Response } from "express";

import { Inventory, Shopping_list, Shopping_List_Product, Product, Warning, User, Household } from "../models";

import type { IdRequest, IdResponse, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";

import { siebenTage } from "../consts.ts";

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError, Op
} from "sequelize";

type Shopping_List_ProductBody = {
    bought: boolean
    amount: number
}

type ProductData = {
    id: number,
    Shopping_List_Product: Shopping_List_ProductBody
}

const ProductDataScheme = z.object({
    id: z.int().min(0),
    Shopping_List_Product: z.object({
        bought: z.boolean(),
        amount: z.number().min(0), 
    })
})

type shoppingListContent = 
    { 
    name: string
    description: string | null
    inventory: { id:number, name:string} | null
    total: number | null
    products: {
        Data: Shopping_list,
        Warnings: Warning
        Shopping_List_Product: Shopping_List_ProductBody
    }[] } ;

type shoppingListBody =
    { name: string, description: string | null };

const shoppingListBodyScheme = z.object({
    name: z.string(),
    description: z.optional( z.string())
})
    
const IdRequestScheme = z.object({
    id: z.int().min(0)
})

const FirstEntry = 0;

// Neues Shopping_list anlegen ohne Inventar
// POST Shopping_listBody
export async function createShopping_list(
  req: Request< {}, IdResponse | ErrorResponse, shoppingListBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const user_id = Number( req.user!.id); // Extracted from the access token.
    try {
        const validatedBody = shoppingListBodyScheme.parse( req.body);
        const { name, description} = validatedBody;
        const d = await Shopping_list.create( 
            { name, description, user_id});        
        return res.status(HttpStatus.HTTP_OK).json( {id: d.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid shopping list data",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof UniqueConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["unique_constraint"],
                    "field": [err.errors?.[FirstEntry]?.path!],
                    "message": [err.errors?.[FirstEntry]?.message!]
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

// Shopping-List-Inhalt abrufen
// GET /:id
export async function getShopping_listData(
  req: Request,
  res: Response<shoppingListContent | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.

    try {
        const slId = Number( req.params.id);
        if( Number.isNaN( slId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }

        const shopping_listData: Shopping_list | null = await Shopping_list.findByPk( slId);

        if( !shopping_listData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Shopping list not found"
            })
        }
                        
        const { name, description, inventory_id, total} = shopping_listData;
        let inventoryData = null
        let hState: string | null = null
        if( inventory_id){ // Shopping-List gehört zu einem Inventar.
            inventoryData = await Inventory.findByPk( inventory_id);
            // @ts-ignore
            const hls = await inventoryData.getHouseholds();
            // 1-1-Beziehung: genau ein Haushalt.

            const currUser = await User.findByPk( currUserId);
            const hl: Household[] = 
            // @ts-ignore
                await currUser!.getHouseholds();
            let householdFound = false;
            for( const h of hl){
                if( h.inventory_id == inventory_id){
                    householdFound = true;
                    break;
                }
            }
            if( !householdFound){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not a member of the household/inventory."
                })
            }

            hState = hls[FirstEntry].state;
        }else{ // Shopping list ohne Inventory
            if( currUserId != shopping_listData.user_id ){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not the owner of the shopping list."
                })
            }
        }

        // @ts-ignore
        const products = await shopping_listData.getProducts();
        const now = new Date();
        const plw = await Promise.all(
            products.map(
                async (p:Product) => {
                    let wl: Warning[] = [];
                    if( hState){                    
                        // @ts-ignore
                        wl = await p.getWarnings({
                            where: {
                                [Op.or]: [
                                    { states: {
                                        [Op.contains]: [ hState]
                                    }},
                                    { states: { [Op.eq]: [] } }
                                ]
                            },
                            order: [[
                                'createdAt', 'DESC' // Jüngste Warnung zuerst.
                            ]]
                    })}else{ // kein Bundesland im Haushalt
                        // @ts-ignore
                        wl = await p.getWarnings();
                    };                    
                    
                    const wln = wl.map(
                        (w:Warning) => { return({
                            Data: w, 
                            new: (now.getTime() - w.updatedAt.getTime()) < siebenTage
                        })}
                    );

                    const invProd = await Shopping_List_Product.findOne({
                        attributes: [
                            'bought', 'amount'],
                        where: {
                                shopping_list_id: slId,
                                product_id: p.id
                            }
                        }
                    );

                    return({
                        Data: p,
                        Warnings: wln,
                        Shopping_List_Product: invProd
                    })
                }
            )
        )

        return res.status(HttpStatus.HTTP_OK).json( {
            name, description, total,
            inventory: (
                inventoryData?
                    { id: inventoryData.id, name: inventoryData.name} :
                    null
            ),
            products: plw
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

// Daten ändern: einzelnes Produkt verändern/hinzufügen.
// PATCH /:id ProductData
export async function setProductData(
  req: Request< {id:string}, IdResponse | ErrorResponse, ProductData>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const slId = Number( req.params.id);
        if( Number.isNaN( slId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const sl: Shopping_list | null = await Shopping_list.findByPk( slId);
        if( !sl){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Shopping list not found"
            })
        }

        const { inventory_id} = sl;
        if( inventory_id){ // Shopping-List gehört zu einem Inventar.
            const inventoryData = await Inventory.findByPk( inventory_id);
            // @ts-ignore
            const hls = await inventoryData.getHouseholds();
            // 1-1-Beziehung: genau ein Haushalt.

            const currUser = await User.findByPk( currUserId);
            // @ts-ignore
            const hl: Household[] = await currUser!.getHouseholds();
            let householdFound = false;
            for( const h of hl){
                if( h.inventory_id == inventory_id){
                    householdFound = true;
                    break;
                }
            }
            if( !householdFound){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not a member of the household/inventory."
                })
            }
        }else{ // Shopping list ohne Inventory
            if( currUserId != sl.user_id ){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not the owner of the shopping list."
                })
            }
        }

        const validatedData = ProductDataScheme.parse( req.body);

        const prod = await Product.findByPk( validatedData.id);
        if( !prod){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found."
            })
        }
        // @ts-ignore
        const prod_exists = await sl.hasProduct( prod);
        
        if( prod_exists){
            await Shopping_List_Product.update(
                validatedData.Shopping_List_Product,
                {
                    where: {
                        shopping_list_id: slId,
                        product_id: validatedData.id
                    }
                }
            )
        }else{
            // @ts-ignore
            await sl.addProduct(
                prod, {
                    through: validatedData.Shopping_List_Product
                }
            )
        }               

        return res.status(HttpStatus.HTTP_OK).json( {id: slId});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid product data",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof UniqueConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["unique_constraint"],
                    "field": [err.errors?.[FirstEntry]?.path!],
                    "message": [err.errors?.[FirstEntry]?.message!]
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

// Einzelnes Produkt löschen.
// DEL /:id/product { id: number} 
export async function delProduct(
  req: Request< {id:string}, IdResponse | ErrorResponse, IdRequest>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const slId = Number( req.params.id);
        if( Number.isNaN( slId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const sl: Shopping_list | null = await Shopping_list.findByPk( slId);
        if( !sl){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const { inventory_id} = sl;
        if( inventory_id){ // Shopping-List gehört zu einem Inventar.
            const inventoryData = await Inventory.findByPk( inventory_id);
            // @ts-ignore
            const hls = await inventoryData.getHouseholds();
            // 1-1-Beziehung: genau ein Haushalt.

            const currUser = await User.findByPk( currUserId);
            // @ts-ignore
            const hl: Household[] = await currUser!.getHouseholds();
            let householdFound = false;
            for( const h of hl){
                if( h.inventory_id == inventory_id){
                    householdFound = true;
                    break;
                }
            }
            if( !householdFound){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not a member of the household/inventory."
                })
            }
        }else{ // Shopping list ohne Inventory
            if( currUserId != sl.user_id ){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not the owner of the shopping list."
                })
            }
        }

        const validatedData = IdRequestScheme.parse( req.body);

        const prod = await Product.findByPk( validatedData.id);
        if( !prod){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found."
            })
        }
        // @ts-ignore
        const prod_exists = await sl.hasProduct( prod);
        
        if( prod_exists){
            await Shopping_List_Product.destroy({
                where: {
                    shopping_list_id: slId,
                    product_id: validatedData.id
                }
            })
        }else{ // product not in shopping list
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Product not in shopping list."
            });
        }
                      
        return res.status(HttpStatus.HTTP_OK).json( {id: slId});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid product number",
                errors: z.flattenError(err).fieldErrors,
            });
        }
        if (err instanceof UniqueConstraintError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "database_error",
                errors: {
                    "type": ["unique_constraint"],
                    "field": [err.errors?.[FirstEntry]?.path!],
                    "message": [err.errors?.[FirstEntry]?.message!]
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
    
// Shopping list löschen
// DEL /:id
export async function delShoppingList(
  req: Request,
  res: Response<{} | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const slId = Number( req.params.id);
        if( Number.isNaN( slId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const sl: Shopping_list | null = await Shopping_list.findByPk( slId);
        if( !sl){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Shopping list not found"
            })
        }

        const { inventory_id} = sl;
        if( inventory_id){ // Shopping-List gehört zu einem Inventar.
            const inventoryData = await Inventory.findByPk( inventory_id);
            // @ts-ignore
            const hls = await inventoryData.getHouseholds();
            // 1-1-Beziehung: genau ein Haushalt.

            const currUser = await User.findByPk( currUserId);
            // @ts-ignore
            const hl: Household[] = await currUser!.getHouseholds();
            let householdFound = false;
            for( const h of hl){
                if( h.inventory_id == inventory_id){
                    householdFound = true;
                    break;
                }
            }
            if( !householdFound){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not a member of the household/inventory."
                })
            }
        }else{ // Shopping list ohne Inventory
            if( currUserId != sl.user_id ){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Current user is not the owner of the shopping list."
                })
            }
        }

        await sl.destroy( );

        return res.status(HttpStatus.HTTP_OK).json( {});
    } catch (err) {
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
