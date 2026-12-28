\# SupportDesk – Day 25: n8n Workflow Automation



\## 1. Overview

This project demonstrates workflow automation using self-hosted n8n Community Edition and Docker.



\## 2. Environment

\- n8n Version: 3.7.4

\- Docker Desktop

\- PostgreSQL

\- SupportDesk API

\- Postman



\## 3. Setup

Run n8n using Docker Compose:



```powershell

docker compose up -d

```



Open n8n:

http://localhost:5678



Health check:

http://localhost:5678/healthz



Persistent Docker volume: `n8n\_data`



\## 4. Workflows Created



\### Workflow 1: Day25-Basic-Workflow

\- Manual Trigger

\- Edit Fields

\- IF condition

\- Tested True and False branches.



\### Workflow 2: Day25-Webhook-Integration

\- Webhook receives ticket JSON.

\- Edit Fields extracts ticket details.

\- Validation IF checks ticket ID and title.

\- Priority IF routes urgent and standard tickets.

\- Mock notification nodes prepare notification output.

\- API failure path handles failed HTTP requests.



\## 5. Priority Routing



| Priority | Notification |

|---|---|

| URGENT (P1) | Urgent |

| HIGH (P2) | Urgent |

| MEDIUM (P3) | Standard |

| LOW (P4) | Standard |



\## 6. Test Scenarios

1\. URGENT priority – Urgent notification.

2\. HIGH priority – Urgent notification.

3\. MEDIUM priority – Standard notification.

4\. LOW priority – Standard notification.

5\. Invalid ticket data – Invalid notification.

6\. API failure – Error notification.



\## 7. Important Concepts

\- Workflow automation

\- Triggers and actions

\- Webhooks

\- HTTP Request

\- Expressions

\- IF conditions

\- Execution history

\- Error handling

\- Docker persistent storage



\## 8. Limitations

\- Ticket creation is simulated using Postman webhook requests; direct backend event integration is not implemented.

\- Notifications are local mock outputs; no real email or external notification was sent.

\- Webhook authentication is not enabled in this local testing setup. It must be configured before real integration.

\- Test credentials and secrets must not be committed.



\## 9. Exported Files

\- Day25-Basic-Workflow.json

\- Day25-Webhook-Integration.json



\## 10. Conclusion

Successfully explored n8n and created, tested, and exported workflows for SupportDesk ticket priority routing, validation, mock notifications, and API error handling.

