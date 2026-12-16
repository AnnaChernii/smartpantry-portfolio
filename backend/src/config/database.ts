// Establish connection to database according to parameters given in .env.

import { Sequelize } from "sequelize";

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

const port = Number(requireEnv("PG_PORT"));
if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PG_PORT must be a positive integer");
}

const database = new Sequelize({
    dialect: "postgres",
    host: requireEnv("PG_HOST"),
    port,
    database: requireEnv("PG_DB"),
    username: requireEnv("PG_USER"),
    password: requireEnv("PG_PASS"),
});

export default database; 

