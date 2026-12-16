import { afterEach, expect, mock, spyOn, test } from "bun:test";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";

// Test configuration only. No real credentials or database connections.
process.env.JWT_ACCESS_TOKEN_SECRET = crypto.randomUUID();
process.env.JWT_REFRESH_TOKEN_SECRET = crypto.randomUUID();
process.env.DATABASE_URL = "";
Object.assign(process.env, {
    PG_HOST: "localhost", PG_PORT: "5432", PG_DB: "unused_test_db",
    PG_USER: "unused", PG_PASS: "unused",
});

const { createApp } = await import("../src/application.ts");
const { default: database } = await import("../src/config/database.ts");
const { Inventory, User, Shopping_list, Shopping_List_Product, Refresh_Token, Household } =
    await import("../src/models/index.ts");
const originalMode = process.env.NODE_ENV;
let server;

afterEach(async () => {
    mock.restore();
    if (originalMode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalMode;
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        server = undefined;
    }
});

async function start(production = true) {
    process.env.NODE_ENV = production ? "production" : "development";
    server = createApp().listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    return (path, options) => fetch(base + path, options);
}

function authorization() {
    return `Bearer ${jwt.sign({ sub: "1", name: "Test user" }, process.env.JWT_ACCESS_TOKEN_SECRET)}`;
}

test("production serves frontend/assets and keeps API errors separate from HTML", async () => {
    const request = await start();
    const home = await request("/");
    expect(home.status).toBe(200);
    const html = await home.text();
    expect(html).toContain('<div id="root">');
    const script = html.match(/src="([^\"]+\.js)"/)[1];
    const asset = await request(script);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type")).toContain("javascript");
    expect(await asset.text()).toContain("/api");
    expect((await request("/favicon.ico")).status).toBe(200);
    expect((await request("/assets/missing.js")).status).toBe(404);
    expect((await request("/.env")).status).toBe(404);
    expect((await request("/backend/.env")).status).toBe(404);
    const missing = await request("/api/not-a-route");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("content-type")).toContain("application/json");
    expect((await request("/api/health")).status).toBe(200);
    expect((await request("/api/user")).status).toBe(401);
});

test("development preserves existing API URLs and Vite CORS", async () => {
    const request = await start(false);
    expect((await request("/user")).status).toBe(401);
    const health = await request("/api/health", { headers: { Origin: "http://localhost:5173" } });
    expect(health.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
});

test("duplicate registration consistently refers to username, including concurrent duplicates", async () => {
    const request = await start();
    const findUser = spyOn(User, "findOne").mockResolvedValue({ id: 1 });
    const createUser = spyOn(User, "create").mockRejectedValue(new UniqueConstraintError({}));
    const options = {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Existing user", password: crypto.randomUUID() }),
    };
    const expected = { error: "This username is already taken. Please choose another one." };
    const existing = await request("/api/auth/register", options);
    expect(existing.status).toBe(409);
    expect(await existing.json()).toEqual(expected);
    expect(createUser).not.toHaveBeenCalled();
    findUser.mockResolvedValue(null);
    const concurrent = await request("/api/auth/register", options);
    expect(concurrent.status).toBe(409);
    expect(await concurrent.json()).toEqual(expected);
    expect(createUser).toHaveBeenCalledTimes(1);
});

test("household region survives create/read/update and can be cleared to nationwide", async () => {
    const request = await start();
    let household;
    const user = { id: 1, name: "Test user", getHouseholds: async () => [household] };
    spyOn(User, "findByPk").mockResolvedValue(user);
    spyOn(Inventory, "create").mockResolvedValue({ id: 10 });
    spyOn(Inventory, "findByPk").mockResolvedValue({ id: 10, name: "Test pantry" });
    spyOn(Household, "create").mockImplementation(async (values) => {
        household = {
            ...values, id: 20,
            addUser: async () => {}, setUsers: async () => {},
            setDiscounters: async () => {}, getUsers: async () => [user],
            getDiscounters: async () => [],
        };
        return household;
    });
    spyOn(Household, "findByPk").mockImplementation(async () => household);
    spyOn(Household, "update").mockImplementation(async (values) => {
        Object.assign(household, values);
        return [1];
    });
    const headers = { Authorization: authorization(), "Content-Type": "application/json" };
    const body = { name: "Test household", users: [], discounters: [] };
    const region = async () => {
        const response = await request("/api/household/20", { headers });
        expect(response.status).toBe(200);
        return (await response.json()).state;
    };
    expect((await request("/api/household", {
        method: "POST", headers, body: JSON.stringify({ ...body, state: "Berlin" }),
    })).status).toBe(200);
    expect(await region()).toBe("Berlin");
    for (const [extra, expected] of [
        [{ state: "Hamburg" }, "Hamburg"], [{}, "Hamburg"], [{ state: null }, null],
    ]) {
        const response = await request("/api/household/20", {
            method: "PUT", headers, body: JSON.stringify({ ...body, users: [1], ...extra }),
        });
        expect(response.status).toBe(200);
        expect(await region()).toBe(expected);
    }
    expect((await request("/api/household", {
        method: "POST", headers, body: JSON.stringify(body),
    })).status).toBe(200);
    expect(await region()).toBe(null);
});

test("unused shared-record mutations are unavailable even with authentication", async () => {
    const request = await start();
    for (const [method, path] of [
        ["PUT", "/product/1"], ["DELETE", "/product/1"],
        ["POST", "/product/warning"], ["PATCH", "/product/warning/1"],
        ["DELETE", "/product/warning/1"], ["POST", "/discounter"],
        ["PUT", "/discounter/1"], ["DELETE", "/discounter/1"],
    ]) {
        const response = await request("/api" + path, {
            method, headers: { Authorization: authorization() },
        });
        expect(response.status).toBe(404);
    }
});

test("production refresh and logout set and clear the same Secure HttpOnly cookie", async () => {
    const request = await start();
    const refresh = jwt.sign({ sub: "1" }, process.env.JWT_REFRESH_TOKEN_SECRET);
    spyOn(Refresh_Token, "findOne").mockResolvedValue({ userId: 1, destroy: async () => {} });
    spyOn(Refresh_Token, "create").mockResolvedValue({});
    spyOn(Refresh_Token, "destroy").mockResolvedValue(1);
    spyOn(User, "findByPk").mockResolvedValue({ id: 1, name: "Test user" });
    const response = await request("/api/auth/refresh", {
        method: "POST", headers: { Cookie: `refreshToken=${refresh}` },
    });
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie");
    for (const value of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) expect(cookie).toContain(value);
    const logout = await request("/api/auth/logout", { method: "POST" });
    expect(logout.status).toBe(200);
    expect(logout.headers.get("set-cookie")).toContain("Path=/");
});

test("transfer rejects foreign lists before reading or changing their items", async () => {
    const request = await start();
    const updateInventory = mock(async () => {});
    spyOn(Inventory, "findByPk").mockResolvedValue({ id: 10, update: updateInventory });
    spyOn(User, "findByPk").mockResolvedValue({ getHouseholds: async () => [{ inventory_id: 10 }] });
    const list = spyOn(Shopping_list, "findByPk");
    spyOn(database, "transaction").mockImplementation(async (callback) => callback({ LOCK: { UPDATE: "UPDATE" } }));
    const items = spyOn(Shopping_List_Product, "findAll").mockResolvedValue([]);
    for (const record of [
        { id: 20, inventory_id: null, user_id: 2 },
        { id: 20, inventory_id: 99, user_id: 1 },
    ]) {
        list.mockResolvedValue(record);
        const response = await request("/api/inventory/10/shopping_list", {
            method: "PUT", headers: { Authorization: authorization(), "Content-Type": "application/json" },
            body: JSON.stringify({ id: 20 }),
        });
        expect(response.status).toBe(403);
    }
    expect(items).not.toHaveBeenCalled();
    expect(updateInventory).not.toHaveBeenCalled();

    for (const record of [
        { id: 20, inventory_id: null, user_id: 1 },
        { id: 20, inventory_id: 10, user_id: 2 },
    ]) {
        list.mockResolvedValue(record);
        const response = await request("/api/inventory/10/shopping_list", {
            method: "PUT", headers: { Authorization: authorization(), "Content-Type": "application/json" },
            body: JSON.stringify({ id: 20 }),
        });
        expect(response.status).toBe(200);
    }
    expect(updateInventory).toHaveBeenCalledTimes(2);
});
