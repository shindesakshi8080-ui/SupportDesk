# SupportDesk — Daily Digest Automation

## Overview
This n8n workflow fetches SupportDesk tickets and generates a daily summary.

## Workflow
Schedule Trigger → Login HTTP Request → Tickets HTTP Request → Split Out → Filter → Aggregate → Code in JavaScript → Get Row(s) → IF

- IF True: Existing run found; stop to prevent duplicate rows.
- IF False: Append summary to Google Sheets → Generate Mock Email Digest.

## Key Features
- Daily schedule: 09:00 Asia/Kolkata.
- Authenticated SupportDesk API request.
- Pagination: fetches tickets in pages of 100.
- Filters and aggregates ticket data.
- Calculates total tickets, status counts and P1–P4 priority counts.
- Identifies the oldest open ticket and its age in hours.
- Uses runId to prevent duplicate daily entries.
- Saves successful summaries to Google Sheets.
- Generates a mock email digest for testing.

## Google Sheets
The workflow appends one summary row per successful, non-duplicate run.

Expected columns:
runId, generatedAt, totalTickets, OPEN, IN_PROGRESS, RESOLVED, CLOSED, P1, P2, P3, P4, oldestOpenId, oldestOpenCreatedAt, oldestOpenAgeHours.

## Error Handling
The Tickets HTTP Request node has Retry On Fail enabled with 3 tries and a 1-second wait.

## Testing Evidence
- API returned 130 tickets.
- Pagination returned 100 + 30 tickets.
- SQL ticket count verified as 130.
- Duplicate run prevention tested.
- Google Sheets append tested.
- Mock email output generated.
- API failure response tested.

## Setup Notes
1. Run SupportDesk backend and database.
2. Configure API login credentials in n8n.
3. Configure Google Sheets service account credentials.
4. Share the spreadsheet with the service account as Editor.
5. Import `02-daily-digest.json` into n8n.
6. Verify credentials and workflow settings before execution.

Do not commit API passwords, tokens, private keys, or credential files.
The workflow is kept unpublished until final testing and review.

---

# Day 27 — SLA Escalation & Reliability

## Workflows
- `03-SLA-Escalation.json` — Detects overdue, unassigned tickets and routes P1/P2 alerts.
- `SD-Notify.json` — Reusable notification workflow for P1 Lead Alert and P2 Team Alert.
- `04-Error-Handler.json` — Captures workflow failure details.

## SLA Rules
The project database does not currently contain a dedicated SLA field. The following are test-only rules:
- URGENT: 1 hour
- HIGH: 4 hours
- MEDIUM: treated as HIGH for testing

These are not production SLA policies.

## Escalation Features
- Schedule Trigger runs every 15 minutes (Asia/Kolkata).
- Authenticated ticket API with pagination.
- Filters unassigned and unresolved tickets.
- Routes URGENT tickets to P1 and HIGH tickets to P2.
- Stores escalation event details in `supportdesk_sla_escalations`.
- Includes duplicate-check logic using event keys.
- Includes failed-comment recovery.
- GET Tickets request uses 3 retry attempts with a 1-second wait.

## Error Handling
- Error Trigger captures workflow name, failed node, error message and execution URL.
- Error Handler is assigned to Daily Digest, Ticket Automation and SLA Escalation.
- Invalid API URL test returned a 404 error.

## Reusable Notification
- P1 reusable notification workflow execution tested successfully.
- P2 reusable notification path is configured but final execution is pending.
- Notification branches currently prepare alert payloads; no external email or Slack provider is configured.

## Recovery Testing
- Failed internal comment recovery was tested successfully.
- Notification and comment statuses are tracked separately.
- Duplicate prevention and all failure-recovery scenarios have not been fully verified.

## Exported Workflows
- `02-Daily-Digest-Main.json`
- `02-Daily-Digest-Testing.json`
- `03-SLA-Escalation.json`
- `04-Error-Handler.json`
- `SD-Notify.json`

## Security Notes
Do not commit API passwords, JWT tokens, private keys, or sensitive customer data.
Verify credentials and environment-specific URLs after importing workflows.

