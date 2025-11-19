# Backend - Medication Manager

## Architecture

- **Runtime**: AWS Lambda (Node.js 18.x)
- **Language**: TypeScript
- **SDK**: AWS SDK v3 (@aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb)
- **Database**: DynamoDB with single-table design
- **API**: API Gateway REST API

## Data Model

DynamoDB single-table design:
- **PK**: `MED#{medicationId}` - Partition key
- **SK**: `META` for medication metadata, `DOSE#{doseId}` for taken doses
- Medications store: id, name, active status, schedule, createdAt
- Doses store: takenAt timestamp

## Schedule Types

- **Daily**: Medication taken every day at specified times
- **Weekly**: Medication taken on specific days of week at specified times
  - daysOfWeek: 0 (Sunday) to 6 (Saturday)

## API Endpoints

### POST /medications
Create a new medication with schedule.

**Request:**
```json
{
  "name": "Aspirin",
  "schedule": {
    "type": "daily",
    "times": ["09:00", "21:00"]
  }
}
```

For weekly schedule:
```json
{
  "name": "Vitamin D",
  "schedule": {
    "type": "weekly",
    "times": ["09:00"],
    "daysOfWeek": [0, 3, 6]
  }
}
```

**Response:** Created medication object

### GET /medications
List all medications with upcoming doses (next 7 days, max 10 doses).

**Response:**
```json
[
  {
    "PK": "MED#uuid",
    "SK": "META",
    "id": "uuid",
    "name": "Aspirin",
    "active": true,
    "schedule": {...},
    "createdAt": "2024-01-15T09:00:00.000Z",
    "upcomingDoses": [
      {
        "doseId": "2024-01-15_09:00",
        "scheduledTime": "2024-01-15T09:00:00",
        "taken": false
      }
    ]
  }
]
```

### POST /medications/{id}/doses/{doseId}/take
Mark a dose as taken.

**Response:**
```json
{
  "message": "Dose taken",
  "doseId": "2024-01-15_09:00",
  "takenAt": "2024-01-15T09:05:00.000Z"
}
```

### POST /medications/{id}/inactive
Mark a medication as inactive (soft delete).

**Response:**
```json
{
  "message": "Medication marked as inactive"
}
```

### DELETE /medications
Delete all records from DynamoDB (dev/testing only).

**Response:**
```json
{
  "message": "Deleted 5 records"
}
```

## Local Development

```bash
npm install
npm run build    # Compile TypeScript
npm test         # Run unit tests
```

## Deployment

```bash
npm run predeploy  # Build and package for Lambda
```

Deployed via CDK (see `/infra` folder).

## Testing

Unit tests use Jest with AWS SDK v3 mocks:
```bash
npm test
```

Tests cover:
- Medication creation with validation
- Schedule requirement enforcement
- Dose tracking
- Error handling
