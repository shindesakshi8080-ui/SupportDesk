import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import { getTicketErrorMessage } from "../features/tickets/api/ticket-api";
import TicketForm from "../features/tickets/components/TicketForm";
import useCreateTicket from "../features/tickets/hooks/useCreateTicket";
import { ApiClientError, getCategories } from "../lib/api-client";

interface TicketCreatePageProps {
  token: string;
  userId: string;
  onUnauthorized: () => void;
  onCreated: (ticketId: string) => void;
}

export default function TicketCreatePage({
  token,
  userId,
  onUnauthorized,
  onCreated,
}: TicketCreatePageProps) {
  const { submit, isSubmitting, error, clearError } = useCreateTicket(
    token,
    userId,
    onUnauthorized
  );
  const categoriesQuery = useQuery({
    queryKey: ["ticket-categories"],
    queryFn: async () => (await getCategories(token)).data,
  });

  useEffect(() => {
    if (
      categoriesQuery.error instanceof ApiClientError &&
      categoriesQuery.error.status === 401
    ) {
      onUnauthorized();
    }
  }, [categoriesQuery.error, onUnauthorized]);

  async function handleSubmit(data: Parameters<typeof submit>[0]) {
    const ticket = await submit(data);
    if (ticket) {
      onCreated(ticket.id);
    }
  }

  return (
    <section aria-labelledby="create-ticket-heading">
      <div className="mb-6">
        <a
          className="text-sm font-semibold text-blue-700 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-blue-700"
          href="#tickets"
        >
          &larr; Back to tickets
        </a>
        <h1
          className="mt-4 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          id="create-ticket-heading"
        >
          Create a ticket
        </h1>
        <p className="mt-2 text-sm text-slate-500">
            Describe the issue and select the category that best matches it.
        </p>
      </div>

        {categoriesQuery.isPending ? (
          <LoadingState label="Loading categories..." />
        ) : categoriesQuery.error ? (
          <div className="space-y-4">
            <ErrorState
              message={getTicketErrorMessage(categoriesQuery.error)}
              title="Unable to load categories"
            />
            <Button
              onClick={() => void categoriesQuery.refetch()}
              type="button"
              variant="secondary"
            >
              Try again
            </Button>
          </div>
        ) : categoriesQuery.data.length === 0 ? (
          <EmptyState
            title="No categories available"
            message="A ticket category must be configured before you can submit a request."
          />
        ) : (
          <TicketForm
            categories={categoriesQuery.data}
            errorMessage={error ? getTicketErrorMessage(error) : null}
            isSubmitting={isSubmitting}
            onChange={clearError}
            onSubmit={handleSubmit}
          />
        )}
    </section>
  );
}
