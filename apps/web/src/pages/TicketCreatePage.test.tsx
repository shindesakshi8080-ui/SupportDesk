import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCategoriesMock, submitMock } = vi.hoisted(() => ({
  getCategoriesMock: vi.fn(),
  submitMock: vi.fn(),
}));

vi.mock("../lib/api-client", () => ({
  ApiClientError: class ApiClientError extends Error {
    status: number | null = null;
    code = "NETWORK_ERROR";
  },
  getCategories: getCategoriesMock,
}));

vi.mock("../features/tickets/hooks/useCreateTicket", () => ({
  default: () => ({
    submit: submitMock,
    isSubmitting: false,
    error: null,
    clearError: vi.fn(),
  }),
}));

import TicketCreatePage from "./TicketCreatePage";

const category = { id: "category-from-api", name: "Account access" };

function renderPage(onCreated = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    onCreated,
    ...render(
      <QueryClientProvider client={queryClient}>
        <TicketCreatePage
          onCreated={onCreated}
          onUnauthorized={vi.fn()}
          token="customer-token"
          userId="customer-id"
        />
      </QueryClientProvider>
    ),
  };
}

describe("TicketCreatePage categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    submitMock.mockResolvedValue({ id: "created-ticket" });
  });

  it("loads categories and submits the chosen API category ID", async () => {
    const user = userEvent.setup();
    getCategoriesMock.mockResolvedValue({ data: [category] });
    const { onCreated } = renderPage();

    expect(await screen.findByRole("option", { name: "Account access" })).toHaveValue(
      category.id
    );
    expect(
      screen.getByText("Describe the issue and select the category that best matches it.")
    ).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Cannot sign in");
    await user.type(screen.getByLabelText("Description"), "Login is unavailable.");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /Category/ }),
      category.id
    );
    await user.click(screen.getByRole("button", { name: "Create ticket" }));

    expect(submitMock).toHaveBeenCalledWith({
      title: "Cannot sign in",
      description: "Login is unavailable.",
      priority: "MEDIUM",
      categoryId: category.id,
    });
    expect(onCreated).toHaveBeenCalledWith("created-ticket");
  });

  it("shows loading and empty states instead of a category input", async () => {
    let resolveCategories!: (value: { data: typeof category[] }) => void;
    getCategoriesMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCategories = resolve;
      })
    );
    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent("Loading categories...");
    expect(screen.queryByRole("textbox", { name: /Category UUID/ })).not.toBeInTheDocument();

    await act(async () => {
      resolveCategories({ data: [] });
    });
    expect(await screen.findByText("No categories available")).toBeInTheDocument();
  });

  it("shows a category fetch error and can retry", async () => {
    const user = userEvent.setup();
    getCategoriesMock
      .mockRejectedValueOnce(new Error("unavailable"))
      .mockResolvedValueOnce({ data: [category] });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Unable to load categories" }))
      .toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("option", { name: "Account access" }))
      .toHaveValue(category.id);
  });
});