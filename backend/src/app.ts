import { ValidationError } from "sequelize";
import database from "./config/database";
import { green, red, back } from "./utils/colours";

import { createApp } from "./application.ts";

const PORT = process.env.PORT || 3000;
const app = createApp();

try{ 
    console.log( green + 'Starting db.' + back);    
    await database.authenticate();

    console.log( green + 'Initializing db.' + back);
    await database.sync();

      app.listen(Number(PORT), "0.0.0.0", () => {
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


    
