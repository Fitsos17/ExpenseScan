# ExpenseScan

## Table of Contents

- [ExpenseScan](#expensescan)
  - [Table of Contents](#table-of-contents)
  - [What is ExpenseScan](#what-is-expensescan)
  - [What this app does](#what-this-app-does)
  - [Tech stack](#tech-stack)
  - [Repository structure](#repository-structure)
  - [Environment variables](#environment-variables)
    - [`server/.env`](#serverenv)
    - [`frontend/.env`](#frontendenv)
  - [Setup and run locally](#setup-and-run-locally)
    - [Prerequisites](#prerequisites)
  - [AWS deployment notes](#aws-deployment-notes)
    - [CDK setup and deploy](#cdk-setup-and-deploy)
    - [Backend setup](#backend-setup)
    - [Frontend setup](#frontend-setup)
    - [Run locally](#run-locally)
  - [Screenshots](#screenshots)
  - [Troubleshooting](#troubleshooting)

## What is ExpenseScan

ExpenseScan is a receipt scanning web application that turns photographed receipts into structured expense records. It stores receipts and user profile summaries in DynamoDB, uses Cognito for authentication, and relies on Google Gemini to extract item, category, and payment details from receipt images.

## What this app does

ExpenseScan allows authenticated users to:

- Sign up and verify their email using AWS Cognito.
- Sign in and upload receipt images (JPEG/PNG).
- Automatically parse receipt content using Google Gemini AI.
- Save receipt metadata, total spent, merchant, category, and item details.
- View a dashboard summary of total spending, receipt count, category breakdown, and AI insights.
- Explore individual receipts and delete them if needed.

## Tech stack

- Frontend: React, Vite
- Backend: Node.js, Express
- Authentication: AWS Cognito
- Database: AWS DynamoDB
- AI: Google Gemini (via `@google/genai`)
- Infrastructure: AWS CDK

## Repository structure

- `frontend/` — React application with routing, auth context, receipt upload, dashboard, and receipt detail pages.
- `server/` — Express backend, Cognito helpers, DynamoDB helpers, receipt routes, and AI integration.
- `aws-resources/` — AWS CDK stack definitions for Cognito and DynamoDB resources.
- `pictures/` — UI screenshots used for documentation.

## Environment variables

This project uses environment variables in the frontend and backend.

### `server/.env`

| Key                            | Description                                                           |
| ------------------------------ | --------------------------------------------------------------------- |
| `FRONTEND_URL`                 | Frontend origin allowed by backend CORS, e.g. `http://localhost:5173` |
| `PORT`                         | Backend listening port, e.g. `3000`                                   |
| `GEMINI_API_KEY`               | Google Gemini API key for AI receipt extraction                       |
| `GEMINI_MODEL`                 | Gemini model name, e.g. `gemini-3.1-flash-lite-preview`               |
| `DYNAMODB_RECEIPTS_TABLE_NAME` | DynamoDB table name from CDK output `expensesTableOutput`             |
| `COGNITO_CLIENT_ID`            | Cognito app client ID from CDK output `userPoolClientIdOutput`        |
| `COGNITO_USER_POOL_ID`         | Cognito user pool ID from CDK output `userPoolIdOutput`               |

### `frontend/.env`

| Key            | Description                                        |
| -------------- | -------------------------------------------------- |
| `VITE_API_URL` | Backend API base URL, e.g. `http://localhost:3000` |

## Setup and run locally

### Prerequisites

- Node.js 18+ installed
- npm installed
- AWS CLI configured if you plan to deploy the CDK stack
- Google Cloud / Gemini API access with a valid API key

## AWS deployment notes

The AWS CDK app in `aws-resources/` deploys:

- A Cognito User Pool and app client
- A DynamoDB table for receipts and profile data

The CloudFormation export names provided by the stack are:

- `userPoolIdOutput`
- `userPoolClientIdOutput`
- `expensesTableOutput`

### CDK setup and deploy

1. Make sure AWS CLI is configured with your target account and region.
2. Install dependencies for the CDK project:

```bash
cd aws-resources
npm install
```

3. Synthesize the CloudFormation template:

```bash
cd aws-resources
cdk synth
```

4. Deploy the CDK stack:

```bash
cd aws-resources
cdk deploy
```

5. After deployment, copy the CloudFormation export values for `userPoolIdOutput`, `userPoolClientIdOutput`, and `expensesTableOutput` into `server/.env`.

### Backend setup

1. Open `server/.env.example` and copy it to `server/.env`.
2. Fill in the values:
   - `FRONTEND_URL` should be the URL of the running frontend.
   - `PORT` is the backend port.
   - `GEMINI_API_KEY` and `GEMINI_MODEL` are required for AI receipt extraction.
   - `DYNAMODB_RECEIPTS_TABLE_NAME`, `COGNITO_CLIENT_ID`, and `COGNITO_USER_POOL_ID` are provided by AWS CDK outputs after infrastructure deployment.
3. Install server dependencies:

```bash
cd server
npm install
```

### Frontend setup

1. Open `frontend/.env.example` and copy it to `frontend/.env`.
2. Set `VITE_API_URL` to the backend URL, for example `http://localhost:3000`.
3. Install frontend dependencies:

```bash
cd frontend
npm install
```

### Run locally

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend:

```bash
cd frontend
npm run dev
```

Then open the frontend URL shown by Vite, typically `http://localhost:5173`.

## Screenshots

ExpenseScan demo screenshots:

![Dashboard](pictures/dashboard.png)
![Single Receipt](pictures/single-receipt.png)
![Sign In](pictures/signin-page.png)
![Sign Up](pictures/signup-page.png)
![Verify Email](pictures/verify-email.png)
![All Receipts](pictures/all-receipts.png)
![Upload Receipt](pictures/upload-receipt.png)

## Troubleshooting

- If the backend returns `WRONG_TOKEN`, the token is invalid or expired and the user must sign in again.
- If `VITE_API_URL` is wrong, frontend API calls will fail.
- If the Gemini request fails, verify `GEMINI_API_KEY` and `GEMINI_MODEL`.
- If the DynamoDB table name is wrong, ensure `DYNAMODB_RECEIPTS_TABLE_NAME` matches the CDK output.
