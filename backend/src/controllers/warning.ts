import fs from "node:fs";
import { readFile } from "node:fs/promises";

import type { Request, Response } from "express";

import { Product, Warning } from "../models";

import type { IdResponse, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { trim, ZodError } from "zod";

import { type FoodWarning, loadWarnings, 
    containsStrings, extractString, convertDateFormat, occursOnlyOnceRegExp, dateFormatGlobal } from "../utils/lebensmittelwarnung.ts";

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
} from "sequelize";
import { back, green } from "../utils/colours.ts";

type WarningBody = { 
    product_id: number
    title: string
    link: string // URL zu lebensmittelwarnung.de
    best_before: Date | null
    packaging: string | null
    text: string
    states: string[] // leer: bundesweit
} ;

const WarningSchema = z.object({
    product_id: z.int().min(0),
    title: z.string().nonempty(),
    link: z.string().nonempty(),
    best_before: z.optional( z.string().regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Date has to be of shape YYYY-MM-DD.")),
    packaging: z.optional( z.string().nonempty()),
    text: z.string().nonempty(),
    states: z.array( z.string().nonempty())
})

// Alle Warnungen zu einem Produkt ermitteln
// GET :id 
export async function collectWarnings(
  req: Request,
  res: Response<IdResponse[] | ErrorResponse>,
) {
    try {
        const pid = Number( req.params.id);
        if( Number.isNaN( pid)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const product: Product | null = await Product.findByPk( pid);
        if( !product){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found"
            })
        }

        // Whitespaces und Sonderzeichen ignorieren.
        const pnm = product.name.match(/\w+/g);
        const prod_name_words: string[] = ( pnm? pnm : []) ;
        const ppw =(
            product.producer?
                product.producer.match(/\w+/g):
                []);        
        const prod_producer_words: string[] = ( ppw? ppw : []);

        const fwl: FoodWarning[] = await loadWarnings();
        // console.log( green + `${fwl.length} warnings` + back);
        // fs.writeFileSync("food_warnings.json", JSON.stringify(fwl, null, 2));        

        // const raw = await readFile("food_warnings.json", "utf8");
        // const fwl = JSON.parse(raw);
        
        const idList:{ id: number}[] = [];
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
                    // console.log( green + `ds: ${ds}` + back);
                    // console.log( green + `occursOnlyOnceRegExp: ${occursOnlyOnceRegExp( dateFormatGlobal, ds)}` + back);
                    // console.log( green + `convertDateFormat: ${convertDateFormat(ds)}` + back);
                    
                    // Prüfen, ob genau ein Datum in 'ds' steht.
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
                    idList.push( { id: w.id});
                }
            }
        }
                
        return res.status(HttpStatus.HTTP_OK).json( idList);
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


// Neue Warnung anlegen (manuell)
// POST  WarningBody 
export async function createWarning(
  req: Request< {id:string}, IdResponse | ErrorResponse, WarningBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const validatedBody = WarningSchema.parse( req.body);

        const productData: Product | null = await Product.findByPk( validatedBody.product_id);
        if( !productData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Product not found"
            })
        }

        const d = await Warning.create( validatedBody);        
        return res.status(HttpStatus.HTTP_OK).json( {id: d.id});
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
}

// Warning ändern 
// PATCH /:id
export async function setWarningData(
  req: Request< {id:string}, IdResponse | ErrorResponse, WarningBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const warning: Warning | null = await Warning.findByPk( id);
        if( !warning){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Warning not found"
            })
        }
        const validatedData = WarningSchema.parse( req.body);
        await warning.update( validatedData);
                
        return res.status(HttpStatus.HTTP_OK).json( {id});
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

// Warning löschen
// DEL /:id
export async function deleteWarning(
  req: Request,
  res: Response<{} | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const warning: Warning | null = await Warning.findByPk( id);
        if( !warning){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Warning not found"
            })
        }
        
        await warning.destroy( );

        return res.status(HttpStatus.HTTP_OK).json( {});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Warning data",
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
