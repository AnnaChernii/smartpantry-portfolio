import type { Request, Response } from "express";

import { Household, User } from "../models";
import {Inventory} from "../models";
import {Discounter} from "../models";
import { userExists} from "./user.ts";
import { discounterExists} from "./discounter.ts";

import type { IdResponse, ErrorResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";

import {
  DatabaseError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
} from "sequelize";

type HouseholdBody = 
    { 
    name: string
    description: string | null
    state: string | null
    users: number[]
    discounters: number[]
 } ;

 type HouseholdResponse = 
    { 
    id: number
    name: string
    description: string | null
    state: string | null
    inventory: {id: number, name: string}
    users: { id: number, name: string}[]
    discounters: { id: number, name: string}[]
 } ;

const HouseholdSchema = z.object({
    name: z.string().nonempty(),
    description: z.optional( z.string().nonempty()),
    state: z.optional(z.string().nonempty().nullable()),
    users: z.array( z.int().min(0)),
    discounters: z.array( z.int().min(0))
})

// Neues Household anlegen
// POST HouseholdBody
export async function createHousehold(
  req: Request< {}, IdResponse | ErrorResponse, HouseholdBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUser = Number( req.user!.id); // Extracted from the access token.
    try {
        const validatedBody = HouseholdSchema.parse( req.body);
        for (const u of validatedBody.users) {
            const e = await userExists( u);
            if( ! e){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Unknown user",
                    errors: {
                        "id": [String(u)]
                    },
                });
            }
        }
        for (const d of validatedBody.discounters) {
            const e = await discounterExists( d);
            if( ! e){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Unknown discounter",
                    errors: {
                        "id": [String(d)]
                    },
                });
            }
        }

        const { name, description, state } = validatedBody;
        const inv = await Inventory.create( {name, updated_by: currUser});
        const household = await Household.create({
            name, description, state: state ?? null,
            owner_id: currUser, inventory_id: inv.id,
        });
        
        const owner = await User.findByPk( currUser);
        // @ts-ignore
        await (household as Household).addUser( owner);

        for (const id of validatedBody.users) {
            const u = await User.findByPk( id);
            // @ts-ignore
            await (household as Household).addUser(u);
        }
        for (const id of validatedBody.discounters) {
            const d = await Discounter.findByPk( id);
            // @ts-ignore
            await (household as Household).addDiscounter(d);
        }

        return res.status(HttpStatus.HTTP_OK).json( {id: household.id});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Household data",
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

// Household suchen
// GET /:id
export async function getHouseholdData(
  req: Request,
  res: Response<HouseholdResponse | ErrorResponse>,
) {
    const currUserId = Number(req.user!.id);
    try {
        const hId = Number( req.params.id);
        if( Number.isNaN( hId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }

        const householdData: Household | null = await Household.findByPk( hId);

        if( !householdData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Household not found."
            })
        }

        const currUser = await User.findByPk(currUserId);
        if (!currUser) {
            return res.status(HttpStatus.HTTP_UNAUTHORIZED).json({
                error: "Current user not found."
            });
        }
        // @ts-ignore
        const userHouseholds: Household[] = await currUser.getHouseholds();
        const isMember = userHouseholds.some(
            (household) => household.id === hId
        );
        if (!isMember) {
            return res.status(HttpStatus.HTTP_FORBIDDEN).json({
                error: "Current user is not a member of the household."
            });
        }
                
        const {id,name,description,state} = householdData;
        const inv = await Inventory.findByPk( householdData.inventory_id);
        // @ts-ignore
        const ul = await householdData.getUsers();
        const users = ul.map(
            (u:User) => { return( { id: u.id, name: u.name});}
        );
        // @ts-ignore
        const dl = await householdData.getDiscounters();
        const discounters = dl.map(
            (d:Discounter) => { return( { id: d.id, name: d.name});}
        );
        return res.status(HttpStatus.HTTP_OK).json({
            id,name,description,state,
            inventory: { id: inv?.id!, name: inv?.name!},
            users, discounters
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

// Daten ändern 
// PUT /:id
export async function setHouseholdData(
  req: Request< {id:string}, IdResponse | ErrorResponse, HouseholdBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const currUser = Number( req.user!.id); // Extracted from the access token.
    try {
        const hId = Number( req.params.id);
        if( Number.isNaN( hId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }

        const household: Household | null = await Household.findByPk( hId);
        if( !household){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Household not found"
            })
        }

        if( currUser !== household.owner_id){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not owner of household."
            })
        }

        const validatedBody = HouseholdSchema.parse( req.body);
        for (const u of validatedBody.users) {
            const e = await userExists( u);
            if( ! e){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Unknown user",
                    errors: {
                        "id": [String(u)]
                    },
                });
            }
        }
        for (const d of validatedBody.discounters) {
            const e = await discounterExists( d);
            if( ! e){
                return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                    error: "Unknown discounter",
                    errors: {
                        "id": [String(d)]
                    },
                });
            }
        }

        const { name, description, state } = validatedBody;
        await Household.update(
            { name, description, ...(state !== undefined ? { state } : {}) },
            { where: { id: hId}}
        );
        // @ts-ignore
        household.setUsers( []);
        for (const id of validatedBody.users) {
            const u = await User.findByPk( id);
            // @ts-ignore
            await (household as Household).addUser(u);
        }
        // @ts-ignore
        household.setDiscounters( []);
        for (const id of validatedBody.discounters) {
            const d = await Discounter.findByPk( id);
            // @ts-ignore
            await (household as Household).addDiscounter(d);
        }                

        return res.status(HttpStatus.HTTP_OK).json( {id: hId});
    } catch (err) {
        if (err instanceof ZodError) {
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Invalid Household data",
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

// Household löschen
// DEL /:id
export async function deleteHousehold(
  req: Request,
  res: Response<{} | ErrorResponse>,
) {
    const currUser = Number( req.user!.id); // Extracted from the access token.
    try {
        const hId = Number( req.params.id);
        if( Number.isNaN( hId)){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Invalid id."
            })
        }
        
        const household: Household | null = await Household.findByPk( hId);
        if( !household){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "Household not found"
            })
        }

        if( currUser !== household.owner_id){
            return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
                error: "Current user is not owner of household."
            })
        }
        
        await household.destroy( );

        const inv = await Inventory.findByPk( household.inventory_id);
        await inv?.destroy();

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
