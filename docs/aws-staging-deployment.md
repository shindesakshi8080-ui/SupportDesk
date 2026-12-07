# SupportDesk AWS Staging Deployment

## 1. Project Overview
Project: SupportDesk
AWS Region: Asia Pacific (Mumbai) - ap-south-1
Status: In Progress - AWS staging deployment is not live.

## 2. AWS Setup Completed

- Created AWS account and enabled MFA.
- Created EC2 key pair: supportdeskkey.
- Created Security Group: supportdesk-sg.
- Configured inbound rules:
  - SSH (22): My IP
  - HTTP (80): Anywhere IPv4
  - HTTPS (443): Anywhere IPv4
- Created IAM Role: SupportDesk-EC2-Role.
- Configured AmazonSSMManagedInstanceCore policy.
- Created an S3 bucket for attachments.
- Enabled Block Public Access.
- Enabled default encryption.
- Created monthly AWS Budget: $1 with email alert.

## 3. Docker Local Preparation

- Backend and frontend Docker containers are running locally.
- Configured Nginx reverse proxy for /api/ requests.
- Frontend API base URL configured as /api.
- Frontend is accessible on http://localhost:8080.
- Backend is accessible on http://localhost:3000.
- Verified API proxy routing. Unauthenticated /api/auth/me returns expected HTTP 401.

## 4. Pending Tasks

- EC2 instance creation and deployment.
- RDS PostgreSQL setup in a private network.
- CloudWatch monitoring and alarms.
- HTTPS configuration and staging domain.
- Postman staging API verification.
- Deployment screenshots and final evidence.
- Deployment and rollback verification.

## 5. Deployment Status

EC2 and RDS instances have not been launched.
No live staging URL is available.
AWS staging deployment is pending.

Resources must remain within the Free Tier eligibility requirements.
No paid resources should be created without approval.
