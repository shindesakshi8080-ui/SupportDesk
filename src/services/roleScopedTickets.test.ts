import assert from "node:assert/strict";
import { test } from "node:test";
import {
    createTicketAccessService,
    createTicketAssignmentService,
    createCategoryService,
    createTicketUpdateService,
    summarizeTicketStatuses,
    TicketAssignmentError,
    type TicketActor,
} from "./ticketService";

const ticketId = "550e8400-e29b-41d4-a716-446655440000";
const customer: TicketActor = { id: "customer-id", role: "CUSTOMER" };
const agentA: TicketActor = { id: "agent-a", role: "AGENT" };
const agentB: TicketActor = { id: "agent-b", role: "AGENT" };
const admin: TicketActor = { id: "admin-id", role: "ADMIN" };

test("admin lists all tickets while customers and agents use their own scopes", async () => {
    const calls: string[] = [];
    const service = createTicketAccessService({
        getAllTickets: async () => {
            calls.push("all");
            return [];
        },
        getTicketsByUserId: async (id: string) => {
            calls.push(`customer:${id}`);
            return [];
        },
        getTicketsByAssignedAgentId: async (id: string) => {
            calls.push(`agent:${id}`);
            return [];
        },
        getTicketById: async () => null,
        getTicketByIdForUser: async () => null,
        getTicketByIdForAgent: async () => null,
    } as unknown as Parameters<typeof createTicketAccessService>[0]);

    await service.getAllTickets(admin);
    await service.getAllTickets(customer);
    await service.getAllTickets(agentA);

    assert.deepEqual(calls, ["all", "customer:customer-id", "agent:agent-a"]);
});

test("ticket details are limited to the customer's ownership or agent assignment", async () => {
    const calls: string[] = [];
    const service = createTicketAccessService({
        getAllTickets: async () => [],
        getTicketsByUserId: async () => [],
        getTicketsByAssignedAgentId: async () => [],
        getTicketById: async () => ({ id: ticketId }),
        getTicketByIdForUser: async (id: string, userId: string) => {
            calls.push(`customer:${id}:${userId}`);
            return userId === customer.id ? { id } : null;
        },
        getTicketByIdForAgent: async (id: string, assignedAgentId: string) => {
            calls.push(`agent:${id}:${assignedAgentId}`);
            return assignedAgentId === agentA.id ? { id } : null;
        },
    } as unknown as Parameters<typeof createTicketAccessService>[0]);

    assert.deepEqual(await service.getTicketById(ticketId, customer), { id: ticketId });
    assert.deepEqual(await service.getTicketById(ticketId, agentA), { id: ticketId });
    assert.equal(await service.getTicketById(ticketId, agentB), null);
    assert.deepEqual(calls, [
        `customer:${ticketId}:${customer.id}`,
        `agent:${ticketId}:${agentA.id}`,
        `agent:${ticketId}:${agentB.id}`,
    ]);
});

test("agents can update only status and updates are scoped to their assignment", async () => {
    const calls: Array<{ id: string; assignedAgentId: string; status: string }> = [];
    const service = createTicketUpdateService({
        updateTicket: async () => null,
        updateTicketForUser: async () => null,
        updateTicketForAgent: async (
            id: string,
            assignedAgentId: string,
            data: { status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" }
        ) => {
            calls.push({ id, assignedAgentId, status: data.status });
            return { id };
        },
    } as unknown as Parameters<typeof createTicketUpdateService>[0]);

    assert.deepEqual(
        await service.updateTicket(ticketId, { status: "IN_PROGRESS" }, agentA),
        { id: ticketId }
    );
    assert.equal(
        await service.updateTicket(
            ticketId,
            { title: "Not allowed", status: "CLOSED" },
            agentA
        ),
        null
    );
    assert.deepEqual(calls, [
        { id: ticketId, assignedAgentId: agentA.id, status: "IN_PROGRESS" },
    ]);
});

test("admins can assign and reassign agents, while other roles are denied", async () => {
    const assignedTo: Array<string | null> = [];
    const service = createTicketAssignmentService({
        findAgentById: async (id: string) =>
            id === agentA.id || id === agentB.id ? { id, role: "AGENT" } : null,
        assignTicket: async (id: string, assignedAgentId: string | null) => {
            assignedTo.push(assignedAgentId);
            return { id, assignedAgentId };
        },
    } as unknown as Parameters<typeof createTicketAssignmentService>[0]);

    await service.assignTicket(ticketId, agentA.id, admin);
    await service.assignTicket(ticketId, agentB.id, admin);
    assert.deepEqual(assignedTo, [agentA.id, agentB.id]);

    for (const actor of [agentA, customer]) {
        await assert.rejects(
            service.assignTicket(ticketId, agentB.id, actor),
            (error: unknown) =>
                error instanceof TicketAssignmentError &&
                error.statusCode === 403 &&
                error.code === "FORBIDDEN"
        );
    }
    assert.deepEqual(assignedTo, [agentA.id, agentB.id]);
});

test("admins cannot assign a ticket to a customer or nonexistent user", async () => {
    const service = createTicketAssignmentService({
        findAgentById: async () => null,
        assignTicket: async () => assert.fail("Invalid agent must not be assigned"),
    } as unknown as Parameters<typeof createTicketAssignmentService>[0]);

    await assert.rejects(
        service.assignTicket(ticketId, "customer-id", admin),
        (error: unknown) =>
            error instanceof TicketAssignmentError &&
            error.statusCode === 404 &&
            error.code === "AGENT_NOT_FOUND"
    );
});

test("admin status summary includes all four states and zero counts", () => {
    assert.deepEqual(
        summarizeTicketStatuses([
            { status: "OPEN", _count: { _all: 3 } },
            { status: "RESOLVED", _count: { _all: 2 } },
        ]),
        {
            total: 5,
            byStatus: {
                OPEN: 3,
                IN_PROGRESS: 0,
                RESOLVED: 2,
                CLOSED: 0,
            },
        }
    );
});

test("category service returns repository categories for the API", async () => {
    const categories = [
        { id: "category-1", name: "Account access" },
        { id: "category-2", name: "Billing" },
    ];
    let repositoryCalls = 0;
    const service = createCategoryService({
        getCategories: async () => {
            repositoryCalls += 1;
            return categories;
        },
    } as unknown as Parameters<typeof createCategoryService>[0]);

    assert.deepEqual(await service.getCategories(), categories);
    assert.equal(repositoryCalls, 1);
});