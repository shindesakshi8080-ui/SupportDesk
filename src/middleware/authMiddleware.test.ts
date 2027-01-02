import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import { after, before, test } from "node:test";
import type { Role } from "@prisma/client";
import express from "express";

let server: Server | undefined;
let baseUrl: string;

before(async () => {
    process.env.JWT_SECRET = "auth-middleware-tests-secret-32-characters";
    const { requireAdmin } = await import("./authMiddleware.js");
    const app = express();

    app.use((req, _res, next) => {
        const role = req.query.role;
        if (role === "ADMIN" || role === "AGENT" || role === "CUSTOMER") {
            req.authUser = {
                id: "user-id",
                name: "Test User",
                email: "test@example.com",
                role: role as Role,
                createdAt: new Date("2026-01-01T00:00:00.000Z"),
            };
        }
        next();
    });

    app.get("/", requireAdmin, (req, res) => {
        res.status(200).json({ data: req.authUser, error: null, meta: {} });
    });

    const testServer = app.listen(0, "127.0.0.1");
    server = testServer;
    await once(testServer, "listening");

    const address = testServer.address();
    if (!address || typeof address === "string") {
        throw new Error("Unable to determine test server address");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    const testServer = server;
    if (testServer) {
        await new Promise<void>((resolve, reject) => {
            testServer.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });
    }
});

test("requireAdmin allows admins and rejects other roles", async () => {
    const adminResponse = await fetch(`${baseUrl}/?role=ADMIN`);
    assert.equal(adminResponse.status, 200);
    assert.equal((await adminResponse.json()).data.role, "ADMIN");

    for (const role of ["AGENT", "CUSTOMER"]) {
        const response = await fetch(`${baseUrl}/?role=${role}`);
        assert.equal(response.status, 403);
        assert.deepEqual(await response.json(), {
            data: null,
            error: {
                code: "FORBIDDEN",
                message: "You are not allowed to access this resource",
            },
            meta: {},
        });
    }
});

test("requireAdmin rejects requests without an authenticated user", async () => {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        data: null,
        error: {
            code: "UNAUTHORIZED",
            message: "Authentication is required",
        },
        meta: {},
    });
});