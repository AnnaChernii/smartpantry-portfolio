import type { Request, Response } from "express";
import database from "../config/database";

import { Inventory, Product, Inventory_Product, User, Household, Shopping_list, 
    Shopping_List_Product, Warning } from "../models";

import type { IdResponse, IdRequest, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";

import { siebenTage } from "../consts.ts";
import { type FoodWarning, loadWarnings, 
    containsStrings, extractString, convertDateFormat, occursOnlyOnceRegExp, dateFormatGlobal } from "../utils/lebensmittelwarnung.ts";

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
  where, Op
} from "sequelize";

type Inventory_Product_Body = { // Produktinformation im Inventar
    storage: string | null
    default_amount: number | null
    amount: number 
    fill_level: string | null
    best_before: Date | null};

type InventoryContent = 
    { 
    name: string
    lastUpdateBy: string
    products: {
        Data: Product
        Warnings: Warning[]
        Inventory_Product: Inventory_Product_Body
    }[] } ;

type ProductData = {
    id: number,
    Inventory_Product: Inventory_Product_Body
}

const ProductDataScheme = z.object({
    id: z.int().min(0),
    Inventory_Product: z.object({
        storage: z.optional( z.string()),
        default_amount: z.optional( z.int().min(1)),
        amount: z.number().min(0), 
        fill_level: z.optional( z.string()),
        best_before: z.optional(z.string().regex(
            /^\d{4}-\d{2}-\d{2}$/,
            "Date has to be of shape YYYY-MM-DD."))
    })
})

const IdRequestScheme = z.object({
    id: z.int().min(0)
})

// Neues Inventory anlegen: siehe Household

// Inventarinhalt liefern
// GET /:id
export async function getInventoryData(
  req: Request,
  res: Response<InventoryContent | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.

    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }

        const inventoryData: Inventory | null = await Inventory.findByPk( invId);

        if( !inventoryData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }
                
        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        // @ts-ignore
        const hls = await inventoryData.getHouseholds();
        // 1-1-Beziehung: genau ein Haushalt.
        const hState: string | null = hls[0].state;

        // @ts-ignore
        const products = await inventoryData.getProducts();
        const now = new Date();
        const pl = await Promise.all(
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
                        wl = await p.getWarnings({
                            order: [[
                                'createdAt', 'DESC' // Jüngste Warnung zuerst.
                            ]]
                        });
                    };                    
                    
                    const wln = wl.map(
                        (w:Warning) => { return({
                            Data: w, 
                            new: (now.getTime() - w.updatedAt.getTime()) < siebenTage
                        })}
                    );

                    const invProd = await Inventory_Product.findOne({
                        attributes: [
                            'storage', 'default_amount', 'amount', 'fill_level', 'best_before'],
                        where: {
                                inventory_id: invId,
                                product_id: p.id
                            }
                        }
                    );

                    return({
                        Data: p,
                        Warnings: wln,
                        Inventory_Product: invProd
                    })
                }
            )
        )

        return res.status(HttpStatus.HTTP_OK).json( {
            name:inventoryData.name, lastUpdateBy: currUser?.name!,
            products: pl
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
// PATCH /:id

export async function setProductData(
  req: Request< {id:string}, IdResponse | ErrorResponse, ProductData>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const inventory: Inventory | null = await Inventory.findByPk( invId);
        if( !inventory){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        const validatedData = ProductDataScheme.parse( req.body);

        const prod = await Product.findByPk( validatedData.id);
        if( !prod){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found."
            })
        }
        // @ts-ignore
        const prod_exists = await inventory.hasProduct( prod);
        
        if( prod_exists){
            await Inventory_Product.update(
                validatedData.Inventory_Product,
                {
                    where: {
                        inventory_id: invId,
                        product_id: validatedData.id
                    }
                }
            )
        }else{
            // @ts-ignore
            await inventory.addProduct(
                prod, {
                    through: validatedData.Inventory_Product
                }
            )
        }               

        return res.status(HttpStatus.HTTP_OK).json( {id: invId});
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

// Einzelnes Produkt löschen.
// DEL /:id { id: number} 
export async function delProduct(
  req: Request< {id:string}, IdResponse | ErrorResponse, IdRequest>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const inventory: Inventory | null = await Inventory.findByPk( invId);
        if( !inventory){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        const validatedData = IdRequestScheme.parse( req.body);

        const prod = await Product.findByPk( validatedData.id);
        if( !prod){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found."
            })
        }
        // @ts-ignore
        const prod_exists = await inventory.hasProduct( prod);
        
        if( prod_exists){
            await Inventory_Product.destroy({
                where: {
                    inventory_id: invId,
                    product_id: validatedData.id
                }
            })
        }else{ // product not in inventory
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Product not in inventory."
            });
        }
                      
        return res.status(HttpStatus.HTTP_OK).json( {id: invId});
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
    

// POST /:id/shopping_list - 
// Shopping-Liste erzeugen
// Alle Produkte übernehmen mit:
//   amount = 0 oder fill_level in { 'empty', 'low'}
// default_amount übernehmen (falls vorhanden)?

type shoppingListBody =
    { name: string, description: string | null };

const shoppingListBodyScheme = z.object({
    name: z.string(),
    description: z.optional( z.string())
})

export async function getShoppingList(
  req: Request< {id:string}, IdResponse | ErrorResponse, shoppingListBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const inventory: Inventory | null = await Inventory.findByPk( invId);
        if( !inventory){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        const { name, description } = shoppingListBodyScheme.parse( req.body);

        const sl = await Shopping_list.create( {
            name, description, user_id: currUserId, inventory_id: invId
        });
        // @ts-ignore
        const pl = await inventory.getProducts({
            through: {
                where: { // inventory_product
                    [Op.or]: [
                        {amount: 0},
                        {fill_level: 'empty'},
                        {fill_level: 'low'}
                    ]                
                }}
        });
        for( const p of pl){
            const inventoryProduct =
                p.get("Inventory_Product") as Inventory_Product | undefined;
            // @ts-ignore
            await sl.addProduct( 
                    p, { through: {
                        bought: false,
                        amount: inventoryProduct?.default_amount ?? 1
                    }}
                );            
        }
                              
        return res.status(HttpStatus.HTTP_OK).json( {id: sl.id});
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

// Shopping-Liste nach dem Einkauf mit dem Inventar abgleichen.
// Amount bei bereits vorhandenen Produkten erhöhen.
// Neue Produkte hinzufügen.
// Gekaufte Positionen werden nach erfolgreicher Übertragung entfernt.
// PUT /:id/shopping_list { id: number } ; Inventar-Id, Shopping-List-Id
//    { id: number} // Shopping-List.
export async function putShoppingList(
  req: Request< {id:string}, IdResponse | ErrorResponse, IdRequest>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const inventory: Inventory | null = await Inventory.findByPk( invId);
        if( !inventory){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        const validatedData = IdRequestScheme.parse( req.body);

        const sl = await Shopping_list.findByPk( validatedData.id);
        if( !sl){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Shopping list not found."
            })
        }

        const transferred = await database.transaction(async (transaction) => {
            // Always lock the inventory before the list. This serializes transfers
            // into the same inventory, including products not yet stored there.
            const lockedInventory = await Inventory.findByPk(invId, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            const lockedList = await Shopping_list.findByPk(sl.id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!lockedInventory || !lockedList) {
                throw new Error("Inventory or shopping list no longer exists.");
            }

            // Membership in the target inventory does not grant access to
            // somebody else's independent list or a list from another inventory.
            const allowed = lockedList.inventory_id == null
                ? lockedList.user_id === currUserId
                : lockedList.inventory_id === invId;
            if (!allowed) return false;

            const purchasedItems = await Shopping_List_Product.findAll({
                where: { shopping_list_id: sl.id, bought: true },
                order: [["product_id", "ASC"]],
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            for (const item of purchasedItems) {
                const inventoryItem = await Inventory_Product.findOne({
                    where: { inventory_id: invId, product_id: item.product_id },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (inventoryItem) {
                    await Inventory_Product.increment(
                        { amount: item.amount },
                        {
                            where: { inventory_id: invId, product_id: item.product_id },
                            transaction,
                        },
                    );
                } else {
                    await Inventory_Product.create({
                        inventory_id: invId,
                        product_id: item.product_id,
                        amount: item.amount,
                    }, { transaction });
                }

                // Delete only the locked item actually transferred, not newly
                // checked products that were absent from purchasedItems.
                await item.destroy({ transaction });
            }

            await lockedInventory.update(
                { updated_by: currUserId },
                { transaction },
            );
            return true;
        });

        if (!transferred) {
            return res.status(HttpStatus.HTTP_FORBIDDEN).json({
                error: "This shopping list cannot be transferred to this inventory.",
            });
        }
        
        return res.status(HttpStatus.HTTP_OK).json( {id: sl.id});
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

type numResponse = {
    new: number
};

// Warnungen ermitteln (lebensmittelwarnung.de)
// Zu allen Produkten im Inventar
// GET /:id/warning
export async function collectWarnings(
  req: Request,
  res: Response<numResponse | ErrorResponse>,
) {
    const currUserId = Number( req.user!.id); // Extracted from the access token.
    try {
        const invId = Number( req.params.id);
        if( Number.isNaN( invId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const inventory: Inventory | null = await Inventory.findByPk( invId);
        if( !inventory){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Inventory not found"
            })
        }

        const currUser = await User.findByPk( currUserId);
        // @ts-ignore
        const hl: Household[] = await currUser!.getHouseholds();
        let householdFound = false;
        for( const h of hl){
            if( h.inventory_id == invId){
                householdFound = true;
                break;
            }
        }
        if( !householdFound){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not a member of the household."
            })
        }

        const fwl: FoodWarning[] = await loadWarnings();
        // console.log( green + `${fwl.length} warnings` + back);
        // fs.writeFileSync("food_warnings.json", JSON.stringify(fwl, null, 2));        

        // const raw = await readFile("food_warnings.json", "utf8");
        // const fwl = JSON.parse(raw);

        // @ts-ignore
        const pl = await inventory.getProducts();
        let  newW: number = 0;
        for( const product of pl){        
            // Whitespaces und Sonderzeichen ignorieren.
            const pid = product.id;
            const pnm = product.name.match(/\w+/g);
            const prod_name_words: string[] = ( pnm? pnm : []) ;
            const ppw =(
                product.producer?
                    product.producer.match(/\w+/g):
                    []);        
            const prod_producer_words: string[] = ( ppw? ppw : []);
            
            for( const fw of fwl){
                if( containsStrings( fw.name, prod_name_words) &&
                    containsStrings( fw.description, prod_producer_words)){

                    const exists = (await Warning.count({
                        where: { link: fw.link }
                        })) > 0;
                    if( ! exists){
                        //console.log( green + fw.name + back );  
                        const sl: string | null = extractString(
                                fw.description, "Betroffene Bundesländer nach derzeitigem Stand:", "");
                        // console.log( green + `sl: ${sl}` + back);
                        const ds: string | null = extractString(
                                    fw.description, "Haltbarkeit:", "\n");
                        const bb: string | null = (
                            ds ? (
                                occursOnlyOnceRegExp( dateFormatGlobal, ds) ?
                                    convertDateFormat(ds) : // Exact one date.
                                    "See official warning.") :
                                null);
                                        
                        const w = await Warning.create({
                            product_id: pid,
                            title: fw.name,
                            link: fw.link,
                            best_before: bb,
                            packaging: extractString(
                                fw.description, "Verpackungseinheit:", "\n"),
                            text: extractString(
                                fw.description, "Grund der Meldung:", "\n"),
                            states: (
                                sl? 
                                    sl.split(',').map(s => s.trim()) :
                                    [] )});
                        newW++;
                    }
                }
            }
        }
                
        return res.status(HttpStatus.HTTP_OK).json( { new: newW});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Warning data",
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

// Inventory löschen: siehe Household.

