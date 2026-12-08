import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import { getTicketErrorMessage, ticketQueryKeys } from "../features/tickets/api/ticket-api";
import useTickets from "../features/tickets/hooks/useTickets";
import {
  ApiClientError,
  assignTicket,
  getTicketDashboardSummary,
  getUsers,
  type Ticket,
  type TicketStatus,
  type User,
} from "../lib/api-client";
import { TicketPriorityBadge, TicketStatusBadge } from "../features/tickets/components/TicketStatusBadge";

interface AdminDashboardPageProps {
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

function displayName(
  user: Pick<User, "name" | "email"> | null | undefined
): string {
  return user ? `${user.name} (${user.email})` : "Unassigned";
}

export default function AdminDashboardPage({
  token,
  userId,
  onUnauthorized,
}: AdminDashboardPageProps) {
  const queryClient = useQueryClient();
  const [selectedAgents, setSelectedAgents] = useState<Record<string, string>>({});
  const [assigningTicketId, setAssigningTicketId] = useState<string | null>(null);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [assignmentSuccess, setAssignmentSuccess] = useState<string | null>(null);
  const ticketsQuery = useTickets(token, userId, onUnauthorized);
  const summaryQuery = useQuery({
    queryKey: ["admin", "ticket-summary"],
    queryFn: async () => (await getTicketDashboardSummary(token)).data,
  });
  const usersQuery = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => (await getUsers(token)).data,
  });

  useEffect(() => {
    for (const error of [summaryQuery.error, usersQuery.error]) {
      if (error instanceof ApiClientError && error.status === 401) {
        onUnauthorized();
      }
    }
  }, [onUnauthorized, summaryQuery.error, usersQuery.error]);

  async function saveAssignment(
    event: FormEvent<HTMLFormElement>,
    ticketId: string,
    assignedAgentId: string
  ) {
    event.preventDefault();
    setAssigningTicketId(ticketId);
    setAssignmentError(null);
    setAssignmentSuccess(null);

    try {
      const updatedTicket = (await assignTicket(
        token,
        ticketId,
        assignedAgentId || null
      )).data;
      queryClient.setQueryData<Ticket[]>(
        ticketQueryKeys.list(userId),
        (tickets = []) =>
          tickets.map((ticket) =>
            ticket.id === updatedTicket.id ? updatedTicket : ticket
          )
      );
      setSelectedAgents((selected) => ({
        ...selected,
        [ticketId]: updatedTicket.assignedAgentId ?? "",
      }));
      setAssignmentSuccess(`Assignment updated for ${updatedTicket.ticketNumber}.`);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        onUnauthorized();
      }
      setAssignmentError(getTicketErrorMessage(error));
    } finally {
      setAssigningTicketId(null);
    }
  }

  const users = usersQuery.data ?? [];
  const agents = users.filter((user) => user.role === "AGENT");
  const summary = summaryQuery.data;
  const tickets = ticketsQuery.tickets;
  const ticketError = ticketsQuery.error;

  return (
    <section aria-labelledby="admin-dashboard-heading" className="space-y-9">
      <header>
        <p className="text-sm font-semibold text-blue-700">Administration</p>
        <h1
          className="mt-2 text-2xl font-semibold text-slate-950 sm:text-3xl"
          id="admin-dashboard-heading"
        >
          Admin Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Review every ticket, manage assignments, and view SupportDesk users.
        </p>
      </header>

      <section aria-label="Ticket totals">
        <h2 className="text-base font-semibold text-slate-900">Ticket totals</h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-slate-200 py-5 sm:grid-cols-3 xl:grid-cols-5">
          <div>
            <dt className="text-sm text-slate-600">All tickets</dt>
            <dd className="mt-1 text-2xl font-semibold text-slate-950">
              {summaryQuery.isPending ? "..." : summary?.total ?? 0}
            </dd>
          </div>
          {statuses.map((status) => (
            <div key={status}>
              <dt className="text-sm text-slate-600">
                {status.replaceAll("_", " ")}
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-950">
                {summaryQuery.isPending ? "..." : summary?.byStatus[status] ?? 0}
              </dd>
            </div>
          ))}
        </dl>
        {summaryQuery.error && (
          <p className="mt-3 text-sm text-rose-700" role="alert">
            {getTicketErrorMessage(summaryQuery.error)}
          </p>
        )}
      </section>

      <section aria-labelledby="admin-tickets-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900" id="admin-tickets-heading">
              Ticket management
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Assign or reassign each ticket to an agent.
            </p>
          </div>
          {tickets.length > 0 && (
            <span className="text-sm text-slate-500">
              {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
            </span>
          )}
        </div>

        {assignmentError && (
          <p className="mb-3 text-sm text-rose-700" role="alert">
            {assignmentError}
          </p>
        )}
        {assignmentSuccess && (
          <p className="mb-3 text-sm text-emerald-700" role="status">
            {assignmentSuccess}
          </p>
        )}

        {ticketsQuery.isLoading ? (
          <LoadingState label="Loading all tickets..." />
        ) : ticketError ? (
          <div className="space-y-3">
            <ErrorState message={getTicketErrorMessage(ticketError)} />
            <Button onClick={ticketsQuery.reload} type="button" variant="secondary">
              Retry
            </Button>
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState title="No tickets" message="There are no tickets to manage." />
        ) : (
          <div className="overflow-x-auto border-y border-slate-200">
            <table className="w-full min-w-[980px] text-left">
              <caption className="sr-only">All SupportDesk tickets and assignments</caption>
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr className="text-xs font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3" scope="col">Ticket</th>
                  <th className="px-4 py-3" scope="col">Customer</th>
                  <th className="px-4 py-3" scope="col">Priority</th>
                  <th className="px-4 py-3" scope="col">Status</th>
                  <th className="px-4 py-3" scope="col">Assigned agent</th>
                  <th className="px-4 py-3" scope="col">Manage assignment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((ticket) => {
                  const selectedAgentId =
                    selectedAgents[ticket.id] ?? ticket.assignedAgentId ?? "";
                  const isChanged = selectedAgentId !== (ticket.assignedAgentId ?? "");

                  return (
                    <tr className="align-top" key={ticket.id}>
                      <td className="px-4 py-4">
                        <a
                          className="font-semibold text-blue-800 underline decoration-blue-200 underline-offset-2 hover:text-blue-950"
                          href={`#tickets/${encodeURIComponent(ticket.id)}`}
                        >
                          {ticket.title}
                        </a>
                        <p className="mt-1 text-xs text-slate-500">{ticket.ticketNumber}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {ticket.user?.name ?? "Customer"}
                        {ticket.user?.email && (
                          <span className="mt-1 block text-xs text-slate-500">
                            {ticket.user.email}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <TicketPriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="px-4 py-4">
                        <TicketStatusBadge status={ticket.status} />
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {displayName(ticket.assignedAgent)}
                      </td>
                      <td className="px-4 py-4">
                        <form
                          className="flex min-w-[300px] items-center gap-2"
                          onSubmit={(event) =>
                            void saveAssignment(event, ticket.id, selectedAgentId)
                          }
                        >
                          <label className="sr-only" htmlFor={`agent-${ticket.id}`}>
                            Assign agent to {ticket.ticketNumber}
                          </label>
                          <select
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                            disabled={assigningTicketId !== null || usersQuery.isPending}
                            id={`agent-${ticket.id}`}
                            onChange={(event) =>
                              setSelectedAgents((selected) => ({
                                ...selected,
                                [ticket.id]: event.target.value,
                              }))
                            }
                            value={selectedAgentId}
                          >
                            <option value="">Unassigned</option>
                            {agents.map((agent) => (
                              <option key={agent.id} value={agent.id}>
                                {agent.name}
                              </option>
                            ))}
                          </select>
                          <Button
                            disabled={!isChanged || usersQuery.isPending}
                            loading={assigningTicketId === ticket.id}
                            type="submit"
                          >
                            Assign
                          </Button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="admin-users-heading">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900" id="admin-users-heading">
            Users
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Customer, agent, and administrator accounts.
          </p>
        </div>
        {usersQuery.isPending ? (
          <LoadingState label="Loading users..." />
        ) : usersQuery.error ? (
          <ErrorState message={getTicketErrorMessage(usersQuery.error)} />
        ) : (
          <div className="overflow-x-auto border-y border-slate-200">
            <table className="w-full min-w-[620px] text-left">
              <caption className="sr-only">SupportDesk users</caption>
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr className="text-xs font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3" scope="col">Name</th>
                  <th className="px-4 py-3" scope="col">Email</th>
                  <th className="px-4 py-3" scope="col">Role</th>
                  <th className="px-4 py-3" scope="col">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">{user.name}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{user.email}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{user.role}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
                        new Date(user.createdAt)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}