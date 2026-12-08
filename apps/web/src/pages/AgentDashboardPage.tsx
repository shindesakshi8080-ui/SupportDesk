import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import { getTicketErrorMessage } from "../features/tickets/api/ticket-api";
import TicketList from "../features/tickets/components/TicketList";
import useTickets from "../features/tickets/hooks/useTickets";
import type { TicketStatus } from "../lib/api-client";

interface AgentDashboardPageProps {
  token: string;
  userId: string;
  onUnauthorized: () => void;
}

const statuses: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

export default function AgentDashboardPage({
  token,
  userId,
  onUnauthorized,
}: AgentDashboardPageProps) {
  const { tickets, isLoading, error, reload } = useTickets(
    token,
    userId,
    onUnauthorized
  );
  const counts = {
    OPEN: 0,
    IN_PROGRESS: 0,
    RESOLVED: 0,
    CLOSED: 0,
  };
  for (const ticket of tickets) {
    counts[ticket.status] += 1;
  }

  return (
    <section aria-labelledby="agent-dashboard-heading" className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-blue-700">Assigned queue</p>
        <h1
          className="mt-2 text-2xl font-semibold text-slate-950 sm:text-3xl"
          id="agent-dashboard-heading"
        >
          Agent Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Work tickets assigned to your account, update their status, and reply to customers.
        </p>
      </header>

      <section aria-label="Assigned ticket totals">
        <dl className="grid grid-cols-2 gap-x-5 gap-y-4 border-y border-slate-200 py-5 sm:grid-cols-5">
          <div>
            <dt className="text-sm text-slate-600">Assigned total</dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-950">{tickets.length}</dd>
          </div>
          {statuses.map((status) => (
            <div key={status}>
              <dt className="text-sm text-slate-600">{status.replaceAll("_", " ")}</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-950">
                {counts[status]}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="assigned-tickets-heading">
        <h2 className="mb-4 text-base font-semibold text-slate-900" id="assigned-tickets-heading">
          Assigned tickets
        </h2>
        {isLoading ? (
          <LoadingState label="Loading assigned tickets..." />
        ) : error ? (
          <div className="space-y-3">
            <ErrorState message={getTicketErrorMessage(error)} />
            <button
              className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-700"
              onClick={reload}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState
            title="No assigned tickets"
            message="Tickets assigned to you will appear here."
          />
        ) : (
          <TicketList tickets={tickets} />
        )}
      </section>
    </section>
  );
}