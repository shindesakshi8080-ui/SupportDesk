import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  assignTicketMock,
  getTicketDashboardSummaryMock,
  getUsersMock,
  useTicketsMock,
} = vi.hoisted(() => ({
  assignTicketMock: vi.fn(),
  getTicketDashboardSummaryMock: vi.fn(),
  getUsersMock: vi.fn(),
  useTicketsMock: vi.fn(),
}));

vi.mock("../lib/api-client", () => ({
  ApiClientError: class ApiClientError extends Error {},
  assignTicket: assignTicketMock,
  getTicketDashboardSummary: getTicketDashboardSummaryMock,
  getUsers: getUsersMock,
}));

vi.mock("../features/tickets/hooks/useTickets", () => ({
  default: useTicketsMock,
}));

import AdminDashboardPage from "./AdminDashboardPage";
import AgentDashboardPage from "./AgentDashboardPage";

const agentOne = {
  id: "agent-one",
  name: "Alex Agent",
  email: "alex@example.test",
  role: "AGENT" as const,
  createdAt: "2026-01-15T10:30:00.000Z",
};

const agentTwo = {
  id: "agent-two",
  name: "Jordan Agent",
  email: "jordan@example.test",
  role: "AGENT" as const,
  createdAt: "2026-01-15T10:30:00.000Z",
};

const ticket = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  ticketNumber: "TKT-2026-example",
  title: "Cannot access account",
  description: "The customer cannot sign in.",
  status: "OPEN" as const,
  priority: "HIGH" as const,
  userId: "customer-id",
  assignedAgentId: agentOne.id,
  categoryId: "550e8400-e29b-41d4-a716-446655440002",
  createdAt: "2026-01-15T10:30:00.000Z",
  updatedAt: "2026-01-15T10:30:00.000Z",
  user: {
    id: "customer-id",
    name: "Sam Customer",
    email: "sam@example.test",
    role: "CUSTOMER" as const,
  },
  assignedAgent: {
    id: agentOne.id,
    name: agentOne.name,
    email: agentOne.email,
    role: "AGENT" as const,
  },
};

const users = [
  {
    id: "admin-id",
    name: "Avery Admin",
    email: "avery@example.test",
    role: "ADMIN" as const,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
  agentOne,
  agentTwo,
  {
    id: "customer-id",
    name: "Sam Customer",
    email: "sam@example.test",
    role: "CUSTOMER" as const,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
];

function renderWithQueryClient(element: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>
  );
}

describe("role dashboards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTicketsMock.mockReturnValue({
      tickets: [ticket],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });
    getTicketDashboardSummaryMock.mockResolvedValue({
      data: {
        total: 1,
        byStatus: { OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 },
      },
    });
    getUsersMock.mockResolvedValue({ data: users });
  });

  it("shows admin totals, all user roles, and supports ticket reassignment", async () => {
    const user = userEvent.setup();
    assignTicketMock.mockResolvedValue({
      data: {
        ...ticket,
        assignedAgentId: agentTwo.id,
        assignedAgent: {
          id: agentTwo.id,
          name: agentTwo.name,
          email: agentTwo.email,
          role: "AGENT",
        },
      },
    });
    renderWithQueryClient(
      <AdminDashboardPage
        onUnauthorized={vi.fn()}
        token="admin-token"
        userId="admin-id"
      />
    );

    expect(await screen.findByRole("heading", { name: "Admin Dashboard" })).toBeInTheDocument();
    const totals = screen.getByRole("region", { name: "Ticket totals" });
    await waitFor(() => {
      expect(within(totals).getAllByText("1")).toHaveLength(2);
    });
    expect(screen.getAllByText("Sam Customer").length).toBeGreaterThan(0);
    expect(screen.getByText("Avery Admin")).toBeInTheDocument();
    expect(
      screen.getAllByText("Alex Agent", { exact: true }).length
    ).toBeGreaterThan(0);

    const agentSelect = screen.getByRole("combobox", {
      name: "Assign agent to TKT-2026-example",
    });
    await user.selectOptions(agentSelect, agentTwo.id);
    await user.click(screen.getByRole("button", { name: "Assign" }));

    await waitFor(() => {
      expect(assignTicketMock).toHaveBeenCalledWith(
        "admin-token",
        ticket.id,
        agentTwo.id
      );
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Assignment updated for TKT-2026-example."
    );
  });

  it("shows an assigned ticket queue without assignment or user management controls", async () => {
    render(
      <AgentDashboardPage
        onUnauthorized={vi.fn()}
        token="agent-token"
        userId={agentOne.id}
      />
    );

    expect(await screen.findByRole("heading", { name: "Agent Dashboard" })).toBeInTheDocument();
    expect(screen.getAllByText("Cannot access account").length).toBeGreaterThan(0);
    expect(screen.getByText("Assigned total")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assign" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Users" })).not.toBeInTheDocument();
  });
});