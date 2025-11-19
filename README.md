# Medication Manager

A medication management application for caregivers to track medication schedules and doses for care recipients.

## Features

- ✅ Add medications with daily or weekly schedules
- ✅ View upcoming doses for the next 7 days
- ✅ Mark doses as taken with persistent status
- ✅ Mark medications as inactive
- ✅ At least one scheduled dose required per medication
- ✅ Error handling with descriptive messages
- ✅ Unit tests for core business logic

## Architecture

### Backend
- **Runtime**: AWS Lambda (Node.js 18.x, TypeScript)
- **SDK**: AWS SDK v3 (@aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb)
- **API**: API Gateway REST API
- **Database**: DynamoDB (single-table design)
  - Chosen for serverless compatibility, automatic scaling, and pay-per-request pricing
  - Single-table design with PK/SK pattern for efficient queries
- **Routes**:
  - `POST /medications` - Create medication
  - `GET /medications` - List medications with upcoming doses
  - `POST /medications/{id}/doses/{doseId}/take` - Mark dose as taken
  - `POST /medications/{id}/inactive` - Mark medication as inactive
  - `DELETE /medications` - Delete all records (dev/testing only)

### Frontend
- **Framework**: React 18 with Vite
- **Features**:
  - Add medication form with schedule configuration
  - List medications with upcoming doses
  - Mark doses as taken with visual feedback
  - Error handling and validation

### Infrastructure
- AWS CDK (TypeScript), Lambda, API Gateway, DynamoDB
- **Region**: us-east-1 (configurable)

## Project Structure

```
├── backend/          # Lambda handler (TypeScript)
├── frontend/         # React app (Vite)
├── infra/           # AWS CDK infrastructure
├── deploy.sh        # Deployment script
├── cleanup.sh       # Database cleanup script
└── README.md        # This file
```

## Quick Start

### Prerequisites
- Node.js 18+
- AWS CLI configured with credentials
- AWS CDK CLI (`npm i -g aws-cdk`)

### 1. Deploy Backend

```bash
# Use the deploy script
./deploy.sh
```

Or manually:
```bash
cd backend
npm install
npm run build
npm test
npm run predeploy
cd ../infra
npm install
npm run deploy
```

Note the API URL from CDK output (e.g., `https://xxxxx.execute-api.us-east-1.amazonaws.com/prod/`).

### 2. Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Update `vite.config.js` with your API URL if needed.

Open http://localhost:5173

## Development

### Backend Development
```bash
cd backend
npm run build    # Compile TypeScript
npm test         # Run tests
```

### Frontend Development
```bash
cd frontend
npm run dev      # Start dev server
```

### Clean Up DynamoDB
```bash
./cleanup.sh     # Delete all records
```

## Testing

```bash
cd backend
npm test
```

Tests cover:
- Medication creation with validation
- Schedule requirement enforcement
- Dose tracking
- Error handling

## Design Decisions & Trade-offs

### 1. DynamoDB Single-Table Design

**Decision:** Store medications and doses in one table using PK/SK pattern.

**Structure:**
```
PK: MED#{medicationId}  SK: META          → Medication metadata
PK: MED#{medicationId}  SK: DOSE#{doseId} → Taken dose records
```

**Why:**
- ✅ **Performance**: Single QueryCommand fetches medication + all doses (1 network call)
- ✅ **Cost**: ~50% cheaper than multi-table (1 RCU vs 2+ RCUs per request)
- ✅ **Scalability**: DynamoDB best practice for related data
- ✅ **Atomicity**: Can update medication and doses in single transaction

**Trade-offs:**
- ❌ Steeper learning curve vs traditional relational design
- ❌ Requires upfront access pattern analysis
- ✅ Worth it: Our access pattern (always fetch medication + doses together) is perfect for this

**Alternative Considered:** Multi-table design (MedicationsTable + DosesTable)
- Rejected: Would require 2 queries, higher latency, 2x cost, no cross-table transactions

---

### 2. On-Demand Dose Calculation

**Decision:** Calculate upcoming doses dynamically, only persist taken doses.

**Why:**
- ✅ **Storage**: Saves ~90% storage (10 taken doses vs 70+ pre-generated doses)
- ✅ **Flexibility**: Schedule changes immediately reflected without data migration
- ✅ **Simplicity**: No background jobs to generate future doses
- ✅ **Cost**: Lower storage and write costs

**Trade-offs:**
- ❌ Slight compute overhead on each GET request (~50ms)
- ✅ Worth it: Calculation is fast, storage savings significant, flexibility crucial

**Alternative Considered:** Pre-generate all doses for next 30 days
- Rejected: Complex to maintain, requires background jobs, schedule changes need data updates

---

### 3. Soft Delete (Inactive Flag)

**Decision:** Mark medications as `active: false` instead of deleting.

**Why:**
- ✅ **Audit Trail**: Preserves medication history for compliance
- ✅ **Data Integrity**: Keeps dose records intact
- ✅ **Recovery**: Can reactivate if needed
- ✅ **Analytics**: Historical data available for reporting

**Trade-offs:**
- ❌ Slightly more storage (inactive records remain)
- ❌ Queries must filter by `active` status
- ✅ Worth it: Business requirement, minimal storage cost, critical for healthcare

**Alternative Considered:** Hard delete with archive table
- Rejected: More complex, requires data migration, harder to query historical data

---

### 4. Serverless Architecture

**Decision:** Lambda + API Gateway + DynamoDB (no EC2/RDS).

**Why:**
- ✅ **Cost**: Pay only for usage (~$1-5/month for low traffic)
- ✅ **Scalability**: Auto-scales to zero and to millions
- ✅ **Maintenance**: No servers to patch or manage
- ✅ **Speed**: Deploy in seconds with CDK

**Trade-offs:**
- ❌ Cold starts (~500ms first request)
- ❌ DynamoDB learning curve vs SQL
- ✅ Worth it: Cost savings, zero ops, perfect for this use case

**Alternative Considered:** EC2 + PostgreSQL
- Rejected: $20-50/month minimum, requires maintenance, overkill for simple app

## Future Enhancements

- Notifications/reminders
- Multiple care recipients
- Dose history and analytics
- Mobile app
- Medication interactions checking
