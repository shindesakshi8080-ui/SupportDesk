import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const users = vi.hoisted(() => ({
  admin: {
    id: "admin-id",
    name: "Avery Admin",
    email: "avery@example.test",
    role: "ADMIN" as const,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
  agent: {
    id: "agent-id",
    name: "Alex Agent",
    email: "alex@example.test",
    role: "AGENT" as const,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
  customer: {
    id: "customer-id",
    name: "Sam Customer",
    email: "sam@example.test",
    role: "CUSTOMER" as const,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
}));

vi.mock("./LoginPage", () => ({
  default: ({
    onAuthenticated,
  }: {
    onAuthenticated: (user: (typeof users)[keyof typeof users], token: string) => void;
  }) => (
    <div>
      <button onClick={() => onAuthenticated(users.admin, "admin-token")}>
        Sign in admin
      </button>
      <button onClick={() => onAuthenticated(users.agent, "agent-token")}>
        Sign in agent
      </button>
      <button onClick={() => onAuthenticated(users.customer, "customer-token")}>
        Sign in customer
      </button>
    </div>
  ),
}));

vi.mock("./AdminDashboardPage", () => ({
  default: () => <h1>Admin dashboard view</h1>,
}));

vi.mock("./AgentDashboardPage", () => ({
  default: () => <h1>Agent dashboard view</h1>,
}));

vi.mock("./TicketListPage", () => ({
  default: () => <h1>Customer dashboard view</h1>,
}));

import App from "../App";

describe("App role routing", () => {
  beforeEach(() => {
    window.location.hash = "";
  });

  it.each([
    ["admin", "Admin dashboard view"],
    ["agent", "Agent dashboard view"],
    ["customer", "Customer dashboard view"],
  ] as const)("routes a signed-in %s to its dashboard", async (role, heading) => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    );

    await user.click(screen.getByRole("button", { name: `Sign in ${role}` }));
    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  });
});