import prisma from "../config/prisma";

const ticketRelations = {
    user: {
        select: { id: true, name: true, email: true, role: true },
    },
    assignedAgent: {
        select: { id: true, name: true, email: true, role: true },
    },
} as const;

export function getAllTickets() {
    return prisma.ticket.findMany({
        include: ticketRelations,
        orderBy: { updatedAt: "desc" },
    });
}

export function getTicketsByUserId(userId: string) {
    return prisma.ticket.findMany({
        where: { userId },
        include: ticketRelations,
        orderBy: { updatedAt: "desc" },
    });
}

export function getTicketsByAssignedAgentId(assignedAgentId: string) {
    return prisma.ticket.findMany({
        where: { assignedAgentId },
        include: ticketRelations,
        orderBy: { updatedAt: "desc" },
    });
}

export function findAgentById(id: string) {
    return prisma.user.findFirst({
        where: { id, role: "AGENT" },
        select: { id: true, name: true, email: true, role: true },
    });
}

export function getTicketById(id: string) {
    return prisma.ticket.findUnique({
        where: { id },
        include: ticketRelations,
    });
}

export function getTicketByIdForUser(id: string, userId: string) {
    return prisma.ticket.findFirst({
        where: { id, userId },
        include: ticketRelations,
    });
}

export function getTicketByIdForAgent(id: string, assignedAgentId: string) {
    return prisma.ticket.findFirst({
        where: { id, assignedAgentId },
        include: ticketRelations,
    });
}

export function getTicketStatusCounts() {
    return prisma.ticket.groupBy({
        by: ["status"],
        _count: { _all: true },
    });
}

export function findCategoryById(id: string) {
    return prisma.category.findUnique({
        where: { id },
        select: { id: true },
    });
}

export function getCategories() {
    return prisma.category.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
    });
}

export function getCategoryNames() {
    return prisma.category.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
    }).then((categories) => categories.map(({ name }) => name));
}

export function getLatestTicketComments(ticketId: string) {
    return prisma.comment.findMany({
        where: { ticketId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
            message: true,
            createdAt: true,
        },
    }).then((comments) => comments.reverse());
}

export function getTicketComments(ticketId: string) {
    return prisma.comment.findMany({
        where: { ticketId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
            id: true,
            message: true,
            createdAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}

export function createTicketComment(
    ticketId: string,
    userId: string,
    message: string
) {
    return prisma.comment.create({
        data: { ticketId, userId, message },
        select: {
            id: true,
            message: true,
            createdAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}

export function createTicket(data: {
    ticketNumber: string;
    title: string;
    description: string;
    status: "OPEN";
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
    userId: string;
    assignedAgentId: null;
    categoryId: string;
    createdAt: Date;
    updatedAt: Date;
}) {
    return prisma.ticket.create({
        data: {
            ticketNumber: data.ticketNumber,
            title: data.title,
            description: data.description,
            status: data.status,
            priority: data.priority,
            userId: data.userId,
            assignedAgentId: data.assignedAgentId,
            categoryId: data.categoryId,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
        }
    });
}

export function updateTicket(id: string, data: {
    title?: string;
    status?: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
}) {
    return prisma.ticket.update({
        where: { id },
        data: {
            ...data,
            updatedAt: new Date(),
        },
        include: ticketRelations,
    });
}

export async function assignTicket(id: string, assignedAgentId: string | null) {
    const result = await prisma.ticket.updateMany({
        where: { id },
        data: {
            assignedAgentId,
            updatedAt: new Date(),
        },
    });

    return result.count > 0 ? getTicketById(id) : null;
}

export async function updateTicketForUser(
    id: string,
    userId: string,
    data: { title: string }
) {
    const result = await prisma.ticket.updateMany({
        where: { id, userId },
        data: {
            title: data.title,
            updatedAt: new Date(),
        },
    });

    if (result.count === 0) {
        return null;
    }

    return getTicketByIdForUser(id, userId);
}

export async function updateTicketForAgent(
    id: string,
    assignedAgentId: string,
    data: { status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" }
) {
    const result = await prisma.ticket.updateMany({
        where: { id, assignedAgentId },
        data: {
            status: data.status,
            updatedAt: new Date(),
        },
    });

    if (result.count === 0) {
        return null;
    }

    return getTicketByIdForAgent(id, assignedAgentId);
}
