import type { Request, Response } from "express";

import { Discounter } from "../models";

import type { IdResponse, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";
import bcrypt from "bcrypt"; 

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
} from "sequelize";

type DiscounterBody = 
    { name: string, address: string, URL?: string} ;

const DiscounterSchema = z.object({
    name: z.string().nonempty(),
    address: z.string().nonempty(),
    URL: z.optional(z.string())
})

export async function discounterExists( id: number): Promise<boolean>{
    const userData = await Discounter.findByPk( id);
    return (
        userData != null
    )
}


// Neuen Discounter anlegen
// POST DiscounterBody
export async function createDiscounter(
  req: Request< {}, IdResponse | ErrorResponse, DiscounterBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const validatedBody = DiscounterSchema.parse( req.body);
        const d = await Discounter.create( validatedBody);        
        return res.status(HttpStatus.HTTP_OK).json( {id: d.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Discounter data",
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

// Discounter suchen
// GET /:id
export async function getDiscounterData(
  req: Request,
  res: Response<Discounter | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }

        const DiscounterData: Discounter | null = await Discounter.findByPk( id);

        if( !DiscounterData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Discounter not found"
            })
        }
                
        return res.status(HttpStatus.HTTP_OK).json(DiscounterData);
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

// GET /all - discounters
// GET all Discounters
export async function getDiscounters(
  req: Request,
  res: Response<Discounter[] | ErrorResponse>,
) {
    try {
        const Discounters: Discounter[] = await Discounter.findAll();
        return res.status(HttpStatus.HTTP_OK).json( Discounters);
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
export async function setDiscounterData(
  req: Request< {id:string}, IdResponse | ErrorResponse, DiscounterBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    try {
        const id = Number( req.params.id);
        if( Number.isNaN( id)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        // @ts-ignore
        const discounter: Discounter | null = await Discounter.findByPk( id);
        if( !discounter){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Discounter not found"
            })
        }
        
        const validatedData = DiscounterSchema.parse( req.body);

        await discounter.update( validatedData);

        return res.status(HttpStatus.HTTP_OK).json( {id: discounter.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Discounter data",
                errors: z.flattenError(err).fieldErrors,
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

// Discounter löschen
// DEL /:id
export async function deleteDiscounter(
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
        
        const discounter: Discounter | null = await Discounter.findByPk( id);
        if( !discounter){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Discounter not found"
            })
        }
        
        await discounter.destroy( );

        return res.status(HttpStatus.HTTP_OK).json( {id});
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
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    
