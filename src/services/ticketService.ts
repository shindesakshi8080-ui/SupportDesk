import { randomUUID } from "node:crypto";
import { Prisma, type Role, type TicketStatus } from "@prisma/client";
import * as ticketRepository from "../repositories/ticketRepository";

export interface TicketActor {
    id: string;
    role: Role;
}

export function getTicketListUserId(actor: TicketActor): string | undefined {
    return actor.role === "CUSTOMER" ? actor.id : undefined;
}

export function getTicketListAssignedAgentId(
    actor: TicketActor
): string | undefined {
    return actor.role === "AGENT" ? actor.id : undefined;
}

export function canUpdateTicketFields(
    role: Role,
    fields: string[]
): boolean {
    const allowedFields = role === "CUSTOMER"
        ? ["title"]
        : role === "AGENT"
            ? ["status"]
            : ["title", "status"];

    return fields.every((field) => allowedFields.includes(field));
}

type TicketAccessRepository = Pick<
    typeof ticketRepository,
    | "getAllTickets"
    | "getTicketsByUserId"
    | "getTicketsByAssignedAgentId"
    | "getTicketById"
    | "getTicketByIdForUser"
    | "getTicketByIdForAgent"
>;

export function createTicketAccessService(repository: TicketAccessRepository) {
    return {
        getAllTickets(actor: TicketActor) {
            const userId = getTicketListUserId(actor);
            if (userId) {
                return repository.getTicketsByUserId(userId);
            }

            const assignedAgentId = getTicketListAssignedAgentId(actor);
            if (assignedAgentId) {
                return repository.getTicketsByAssignedAgentId(assignedAgentId);
            }

            return repository.getAllTickets();
        },

        getTicketById(id: string, actor: TicketActor) {
            if (actor.role === "CUSTOMER") {
                return repository.getTicketByIdForUser(id, actor.id);
            }
            if (actor.role === "AGENT") {
                return repository.getTicketByIdForAgent(id, actor.id);
            }
            return repository.getTicketById(id);
        },
    };
}

const ticketAccessService = createTicketAccessService(ticketRepository);
export const getAllTickets = ticketAccessService.getAllTickets;
export const getTicketById = ticketAccessService.getTicketById;

export async function categoryExists(id: string) {
    return Boolean(await ticketRepository.findCategoryById(id));
}

export function createCategoryService(
    repository: Pick<typeof ticketRepository, "getCategories">
) {
    return {
        getCategories: () => repository.getCategories(),
    };
}

const categoryService = createCategoryService(ticketRepository);
export const getCategories = categoryService.getCategories;

interface CreateTicketInput {
    title: string;
    description: string;
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
    categoryId: string;
}

function isUniqueConstraintError(
    error: unknown
): error is Prisma.PrismaClientKnownRequestError {
    return (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
    );
}

function generateTicketNumber(): string {
    return `TKT-${new Date().getUTCFullYear()}-${randomUUID()}`;
}

async function createTicketWithRetry(
    data: CreateTicketInput,
    userId: string,
    attempt: number
) {
    const now = new Date();

    try {
        return await ticketRepository.createTicket({
            ...data,
            ticketNumber: generateTicketNumber(),
            status: "OPEN",
            userId,
            assignedAgentId: null,
            createdAt: now,
            updatedAt: now,
        });
    } catch (error) {
        if (!isUniqueConstraintError(error) || attempt >= 2) {
            throw error;
        }

        return createTicketWithRetry(data, userId, attempt + 1);
    }
}

export function createTicket(data: CreateTicketInput, userId: string) {
    return createTicketWithRetry(data, userId, 0);
}

type TicketUpdateRepository = Pick<
    typeof ticketRepository,
    "updateTicket" | "updateTicketForUser" | "updateTicketForAgent"
>;

export function createTicketUpdateService(repository: TicketUpdateRepository) {
    return {
        updateTicket(
            id: string,
            data: {
                title?: string;
                status?: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
            },
            actor: TicketActor
        ) {
            if (actor.role === "CUSTOMER") {
                if (data.title === undefined) {
                    return Promise.resolve(null);
                }

                return repository.updateTicketForUser(id, actor.id, {
                    title: data.title,
                });
            }

            if (actor.role === "AGENT") {
                if (data.status === undefined || data.title !== undefined) {
                    return Promise.resolve(null);
                }

                return repository.updateTicketForAgent(id, actor.id, {
                    status: data.status,
                });
            }

            return repository.updateTicket(id, data);
        },
    };
}

const ticketUpdateService = createTicketUpdateService(ticketRepository);
export const updateTicket = ticketUpdateService.updateTicket;

export class TicketAssignmentError extends Error {
    constructor(
        message: string,
        public statusCode: number,
        public code: string
    ) {
        super(message);
        this.name = "TicketAssignmentError";
    }
}

type TicketAssignmentRepository = Pick<
    typeof ticketRepository,
    "findAgentById" | "assignTicket"
>;

export function createTicketAssignmentService(
    repository: TicketAssignmentRepository
) {
    return {
        async assignTicket(
            id: string,
            assignedAgentId: string | null,
            actor: TicketActor
        ) {
            if (actor.role !== "ADMIN") {
                throw new TicketAssignmentError(
                    "Only admins can assign tickets",
                    403,
                    "FORBIDDEN"
                );
            }

            if (
                assignedAgentId !== null &&
                !(await repository.findAgentById(assignedAgentId))
            ) {
                throw new TicketAssignmentError(
                    "The selected user is not an agent",
                    404,
                    "AGENT_NOT_FOUND"
                );
            }

            return repository.assignTicket(id, assignedAgentId);
        },
    };
}

const ticketAssignmentService =
    createTicketAssignmentService(ticketRepository);
export const assignTicket = ticketAssignmentService.assignTicket;

export function summarizeTicketStatuses(
    groupedCounts: Array<{ status: TicketStatus; _count: { _all: number } }>
) {
    const byStatus: Record<TicketStatus, number> = {
        OPEN: 0,
        IN_PROGRESS: 0,
        RESOLVED: 0,
        CLOSED: 0,
    };

    for (const { status, _count } of groupedCounts) {
        byStatus[status] = _count._all;
    }

    return {
        total: Object.values(byStatus).reduce((total, count) => total + count, 0),
        byStatus,
    };
}

export async function getTicketSummary() {
    const groupedCounts = await ticketRepository.getTicketStatusCounts();
    return summarizeTicketStatuses(groupedCounts);
}

export function createTicketCommentService(dependencies: {
    getTicketById: (
        id: string,
        actor: TicketActor
    ) => Promise<unknown | null>;
    getComments: (
        ticketId: string
    ) => Promise<Awaited<ReturnType<typeof ticketRepository.getTicketComments>>>;
    createComment: (
        ticketId: string,
        userId: string,
        message: string
    ) => Promise<Awaited<ReturnType<typeof ticketRepository.createTicketComment>>>;
}) {
    return {
        async getTicketComments(id: string, actor: TicketActor) {
            const ticket = await dependencies.getTicketById(id, actor);
            return ticket ? dependencies.getComments(id) : null;
        },

        async createTicketComment(
            id: string,
            message: string,
            actor: TicketActor
        ) {
            const ticket = await dependencies.getTicketById(id, actor);
            if (!ticket) {
                return null;
            }

            return dependencies.createComment(id, actor.id, message);
        },
    };
}

const ticketCommentService = createTicketCommentService({
    getTicketById,
    getComments: ticketRepository.getTicketComments,
    createComment: ticketRepository.createTicketComment,
});

export const getTicketComments = ticketCommentService.getTicketComments;
export const createTicketComment = ticketCommentService.createTicketComment;
