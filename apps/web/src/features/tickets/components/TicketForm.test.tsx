import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Category } from "../../../lib/api-client";
import TicketForm from "./TicketForm";

const categories: Category[] = [
  { id: "category-from-api", name: "Account access" },
  { id: "another-category", name: "Billing" },
];

describe("TicketForm category selection", () => {
  it("submits the selected category ID with the existing create-ticket fields", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <TicketForm
        categories={categories}
        errorMessage={null}
        isSubmitting={false}
        onChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Cannot sign in");
    await user.type(screen.getByLabelText("Description"), "Login fails repeatedly.");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /Category/ }),
      "category-from-api"
    );
    await user.click(screen.getByRole("button", { name: "Create ticket" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Cannot sign in",
      description: "Login fails repeatedly.",
      priority: "MEDIUM",
      categoryId: "category-from-api",
    });
  });

  it("requires selecting a category before submission", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <TicketForm
        categories={categories}
        errorMessage={null}
        isSubmitting={false}
        onChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Cannot sign in");
    await user.type(screen.getByLabelText("Description"), "Login fails repeatedly.");
    await user.click(screen.getByRole("button", { name: "Create ticket" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Select a category.");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});