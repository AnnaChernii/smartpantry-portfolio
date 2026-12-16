import type { Request, Response } from "express";

import { User, Refresh_Token, Household, Shopping_list } from "../models";

import type { ErrorResponse, IdResponse } from "../types";
import * as HttpStatus from "../httpStatusCodes.ts";

import z, { ZodError } from "zod";
import bcrypt from "bcrypt"; 
import { createHash } from "crypto";

export async function userExists( id: number): Promise<boolean>{
    const userData = await User.findByPk( id);
    return (
        userData != null
    )
}

// GET - get data of current user (access token)
type UserBody = // no hashed password
    { name: string, additive: boolean, allergy: string, alcohol: boolean,
        vegetarian: boolean, vegan: boolean, welfare_tier: number, product_display: boolean, budget: number} ;
        
export async function getUserData(
  req: Request,
  res: Response<UserBody | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.

    try {
        const userData = await User.findByPk( userId);
        if( !userData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
                
        const { name, additive, allergy, alcohol, vegetarian, vegan, welfare_tier, product_display, budget} =
            userData;
        return res.status(HttpStatus.HTTP_OK).json({ name, additive, allergy, alcohol, vegetarian, vegan, welfare_tier, product_display, budget});
    } catch (err) {
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error" });        
    }
}    

type HouseholdList =
    { id: number, name: string}[];

// GET /household
export async function getUserHouseholds(
  req: Request,
  res: Response<HouseholdList | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.

    try {
        const userData = await User.findByPk( userId);
        if( !userData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
                
        // @ts-ignore
        const households = await userData.getHouseholds();
        const hl = households.map(
            ( h: Household) => { return( { id: h.id, name: h.name})}
        );

        return res.status(HttpStatus.HTTP_OK).json(hl);
    } catch (err) {
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error" });        
    }
}


type ShoppingLists =
    { id: number, name: string, size: number}[];

// GET /shopping_lists
export async function getUserShoppingLists(
  req: Request,
  res: Response<ShoppingLists | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.

    try {
        const userData = await User.findByPk( userId);
        if( !userData){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
                
        // @ts-ignore
        const shoppingLists = await userData.getShopping_lists();
        const sl = await Promise.all(
            shoppingLists.map(
                async ( l: Shopping_list) =>
                    // @ts-ignore
                    { const s = await l.countProducts();
                        return( { id: l.id, name: l.name, size: s})}
        ));

        return res.status(HttpStatus.HTTP_OK).json( sl);
    } catch (err) {
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error" });        
    }
}

// PATCH {<User attribues>} - patch user data
const UserSchema = z.object({
    name: z.string().nonempty(),
    additive: z.boolean(),    
    allergy: z.string(),
    alcohol: z.boolean(),    
    vegetarian: z.boolean(),    
    vegan: z.boolean(),    
    welfare_tier: z.int().min(1).max(5),
    product_display: z.boolean(),    
    budget: z.optional(z.int().min(0))
})

export async function setUserData(
  req: Request< {}, IdResponse | ErrorResponse, UserBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.
    try {
        let user:User | null = await User.findByPk( userId);
        if( !user){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
        const validatedBody = UserSchema.parse( req.body);
        const { name, additive, allergy, alcohol, vegetarian, vegan, welfare_tier, product_display, budget} =
            validatedBody;
        await user.update( {
            name, 
            additive, allergy, alcohol, vegetarian, vegan, welfare_tier, product_display, budget});

        return res.status(HttpStatus.HTTP_OK).json( {id: userId});
    } catch (err) {
        if (err instanceof ZodError) {
        return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
            error: "Invalid user data",
            errors: z.flattenError(err).fieldErrors,
        });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    

// PATCH Kennwort ändern
type PwdBody = { password: string};
const PwdBodySchema = z.object({
    password: z.string().nonempty()
});

export async function setPwd(
  req: Request< {}, IdResponse | ErrorResponse, PwdBody>,
  res: Response<IdResponse | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.
    try {
        let user:User | null = await User.findByPk( userId);
        if( !user){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
        const validatedBody = PwdBodySchema.parse( req.body);
        const { password} = validatedBody;
        await user.update( {
            password: await bcrypt.hash(password, 10)});

        return res.status(HttpStatus.HTTP_OK).json( {id:userId});
    } catch (err) {
        if (err instanceof ZodError) {
        return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
            error: "Invalid user data",
            errors: z.flattenError(err).fieldErrors,
        });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// User löschen
// DEL 
export async function deleteUser(
  req: Request,
  res: Response<{} | ErrorResponse>,
) {
    const userId = Number( req.user!.id); // Extracted from the access token.
    try {        

        const user: User | null = await User.findByPk( userId);
        if( !user){
            return res.status(HttpStatus.HTTP_NOT_FOUND).json({
                error: "User not found"
            })
        }
        // Delete refresh-Token:
        const refreshToken = req.cookies?.refreshToken;        
        if (refreshToken) {
        await Refresh_Token.destroy({
            where: { hashedToken: hashToken(refreshToken) },
        });
        }
        // Must match the path used when the cookie was set, or the browser keeps it.
        res.clearCookie("refreshToken", { path: "/" });
        
        await user.destroy( );

        return res.status(HttpStatus.HTTP_OK).json( {});
    } catch (err) {
        if (err instanceof ZodError) {
        return res.status(HttpStatus.HTTP_BAD_REQUEST).json({
            error: "Invalid User data",
            errors: z.flattenError(err).fieldErrors,
        });
        }
        console.error(err);
        return res.status(HttpStatus.HTTP_INTERNAL_SERVER_ERROR).json({ error: "Server error!" });        
    }
};    
