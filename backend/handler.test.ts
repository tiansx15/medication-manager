const mockSend = jest.fn();

jest.mock('@aws-sdk/client-dynamodb', () => ({
    DynamoDBClient: jest.fn(() => ({}))
}));

jest.mock('@aws-sdk/lib-dynamodb', () => ({
    DynamoDBDocumentClient: {
        from: jest.fn(() => ({ send: mockSend }))
    },
    PutCommand: jest.fn((params) => params),
    ScanCommand: jest.fn((params) => params),
    QueryCommand: jest.fn((params) => params),
    UpdateCommand: jest.fn((params) => params),
    DeleteCommand: jest.fn((params) => params)
}));

import { handler } from './handler';

describe('Medication Handler', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSend.mockResolvedValue({ Items: [] });
    });

    test('POST /medications creates medication with valid schedule', async () => {
        const event = {
            httpMethod: 'POST',
            path: '/medications',
            body: JSON.stringify({ name: 'Aspirin', schedule: { type: 'daily', times: ['09:00'] } })
        };

        const result = await handler(event);
        expect(result.statusCode).toBe(200);
        expect(mockSend).toHaveBeenCalled();
        const body = JSON.parse(result.body);
        expect(body.name).toBe('Aspirin');
        expect(body.active).toBe(true);
    });

    test('POST /medications fails without schedule', async () => {
        const event = {
            httpMethod: 'POST',
            path: '/medications',
            body: JSON.stringify({ name: 'Aspirin' })
        };

        const result = await handler(event);
        expect(result.statusCode).toBe(400);
        expect(JSON.parse(result.body).error).toContain('schedule required');
    });

    test('POST /medications fails without times', async () => {
        const event = {
            httpMethod: 'POST',
            path: '/medications',
            body: JSON.stringify({ name: 'Aspirin', schedule: { type: 'daily', times: [] } })
        };

        const result = await handler(event);
        expect(result.statusCode).toBe(400);
        expect(JSON.parse(result.body).error).toContain('At least one scheduled dose required');
    });

    test('GET /medications returns list', async () => {
        mockSend.mockResolvedValue({
            Items: [{ PK: 'MED#1', SK: 'META', name: 'Aspirin', active: true, schedule: { type: 'daily', times: ['09:00'] } }]
        });

        const event = { httpMethod: 'GET', path: '/medications' };
        const result = await handler(event);
        
        expect(result.statusCode).toBe(200);
        const body = JSON.parse(result.body);
        expect(Array.isArray(body)).toBe(true);
    });

    test('POST /medications/:id/doses/:doseId/take marks dose as taken', async () => {
        const event = {
            httpMethod: 'POST',
            path: '/medications/123/doses/2024-01-01_09:00/take'
        };

        const result = await handler(event);
        expect(result.statusCode).toBe(200);
        expect(mockSend).toHaveBeenCalled();
        const body = JSON.parse(result.body);
        expect(body.message).toBe('Dose taken');
    });

    test('Returns 404 for unknown routes', async () => {
        const event = { httpMethod: 'GET', path: '/unknown' };
        const result = await handler(event);
        expect(result.statusCode).toBe(404);
    });
});
