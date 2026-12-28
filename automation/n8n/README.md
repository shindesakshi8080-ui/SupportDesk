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
