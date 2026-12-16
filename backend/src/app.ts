import { ValidationError } from "sequelize";
import database from "./config/database";
import { green, red, back } from "./utils/colours";

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors"; // Import the cors middleware

import authRoutes from "./routes/auth.ts";
import userRoutes from "./routes/user.ts";
import discounterRoutes from "./routes/discounter.ts";
import productRoutes from "./routes/product.ts";
import warningRoutes from "./routes/warning.ts";
import householdRoutes from "./routes/household.ts";
import inventoryRoutes from "./routes/inventory.ts";
import shoppingListRoutes from "./routes/shopping_list.ts";

const PORT = process.env.PORT || 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use(cors({
  origin: FRONTEND_ORIGIN,
  credentials: true
}));

app.get("/", (_req, res) => { // Endpoint to check, if server is alive.
  return res.json({ msg: "API up and running" });
});

app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/discounter", discounterRoutes);
app.use("/product", productRoutes);
app.use("/product/warning", warningRoutes);
app.use("/household", householdRoutes);
app.use("/inventory", inventoryRoutes);
app.use("/shopping_list", shoppingListRoutes);


try{ 
    console.log( green + 'Starting db.' + back);    
    await database.authenticate();

    console.log( green + 'Initializing db.' + back);
    await database.sync();

      app.listen(PORT, () => {
        console.log( green + `API running on port ${PORT}` + back);
    });

}catch( err ){
    if (err instanceof ValidationError) {
        console.log( red + "Validation error" + back);

        // Alle einzelnen Fehlerpunkte ausgeben
        for (const item of err.errors) {
            console.log(`- ${item.path}: ${item.message}`);
        }
    }else{
        const error = err as Error;
        console.log( red + 'Launching db: ' + error.message + back);
    }
    process.exitCode = 1;
} 


    
