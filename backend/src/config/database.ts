// Establish connection to database according to parameters given in .env.

import { Sequelize, type Options } from "sequelize";

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

function connectionOptions(): Options {
    const connectionString = process.env.DATABASE_URL;
    if (connectionString) {
        let url: URL;
        try {
            url = new URL(connectionString);
        } catch {
            // Never include the connection string: it contains a password.
            throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
        }
        if (
            !["postgres:", "postgresql:"].includes(url.protocol) ||
            !url.hostname || !url.username || url.pathname.length <= 1
        ) {
            throw new Error("DATABASE_URL must specify a PostgreSQL host, user and database");
        }
        return {
            host: url.hostname,
            port: Number(url.port || 5432),
            database: decodeURIComponent(url.pathname.slice(1)),
            username: decodeURIComponent(url.username),
            password: decodeURIComponent(url.password),
            // Cloud connections always verify TLS, regardless of URL query options.
            dialectOptions: { ssl: { rejectUnauthorized: true } },
        };
    }

    const port = Number(requireEnv("PG_PORT"));
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
        throw new Error("PG_PORT must be an integer between 1 and 65535");
    }
    return {
        host: requireEnv("PG_HOST"),
        port,
        database: requireEnv("PG_DB"),
        username: requireEnv("PG_USER"),
        password: requireEnv("PG_PASS"),
    };
}

const database = new Sequelize({
    dialect: "postgres",
    ...connectionOptions(),
    logging: process.env.NODE_ENV === "production" ? false : console.log,
    pool: { max: 5, min: 0, acquire: 60000, idle: 10000 },
});

export default database;
