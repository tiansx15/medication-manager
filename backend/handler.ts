
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, ScanCommand, UpdateCommand, DeleteCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuid } from 'uuid';

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);
const TABLE = process.env.TABLE_NAME || "MedicationTable";
const CORS_HEADERS = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

interface Schedule {
    type: 'daily' | 'weekly';
    times: string[];
    daysOfWeek?: number[];
}

export const handler = async (event: any) => {
    try {
        console.log('Event:', JSON.stringify(event));
        const httpMethod = event.httpMethod || event.requestContext?.http?.method;
        const path = event.path || event.rawPath || event.requestContext?.http?.path;
        const body = event.body;

        if (httpMethod === "OPTIONS") {
            return { statusCode: 200, headers: { ...CORS_HEADERS, 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }, body: '' };
        }

        if (httpMethod === "POST" && path?.endsWith("/medications")) {
            if (!body) return error("Request body required", 400);
            const input = JSON.parse(body);
            if (!input.name || !input.schedule) return error("Name and schedule required", 400);
            if (!input.schedule.times || input.schedule.times.length === 0) {
                return error("At least one scheduled dose required", 400);
            }
            
            const medicationId = uuid();
            const item = {
                PK: `MED#${medicationId}`,
                SK: "META",
                id: medicationId,
                name: input.name,
                active: true,
                schedule: input.schedule,
                createdAt: new Date().toISOString()
            };
            await db.send(new PutCommand({ TableName: TABLE, Item: item }));
            return ok(item);
        }

        if (httpMethod === "GET" && path?.endsWith("/medications")) {
            const res = await db.send(new ScanCommand({ TableName: TABLE, FilterExpression: "SK = :meta", ExpressionAttributeValues: { ":meta": "META" } }));
            const medications = res.Items || [];
            
            const withDoses = await Promise.all(medications.map(async (med) => {
                const takenDoses = await getTakenDoses(med.PK);
                const doses = await getUpcomingDoses(med.PK, med.schedule, takenDoses);
                return { ...med, upcomingDoses: doses };
            }));
            
            return ok(withDoses);
        }

        const takeMatch = path?.match(/\/medications\/([^\/]+)\/doses\/([^\/]+)\/take$/);
        if (httpMethod === "POST" && takeMatch) {
            const [, medId, doseId] = takeMatch;
            const item = {
                PK: `MED#${medId}`,
                SK: `DOSE#${doseId}`,
                takenAt: new Date().toISOString()
            };
            await db.send(new PutCommand({ TableName: TABLE, Item: item }));
            return ok({ message: "Dose taken", doseId, takenAt: item.takenAt });
        }

        const inactiveMatch = path?.match(/\/medications\/([^\/]+)\/inactive$/);
        if (httpMethod === "POST" && inactiveMatch) {
            const [, medId] = inactiveMatch;
            await db.send(new UpdateCommand({
                TableName: TABLE,
                Key: { PK: `MED#${medId}`, SK: "META" },
                UpdateExpression: "SET active = :false",
                ExpressionAttributeValues: { ":false": false }
            }));
            return ok({ message: "Medication marked as inactive" });
        }

        if (httpMethod === "DELETE" && path?.endsWith("/medications")) {
            const res = await db.send(new ScanCommand({ TableName: TABLE }));
            const items = res.Items || [];
            
            for (const item of items) {
                await db.send(new DeleteCommand({
                    TableName: TABLE,
                    Key: { PK: item.PK, SK: item.SK }
                }));
            }
            
            return ok({ message: `Deleted ${items.length} records` });
        }

        return error("Not Found", 404);
    } catch (err: any) {
        console.error('Error:', err);
        return error(err.message || "Internal Server Error", 500);
    }
};

async function getTakenDoses(pk: string): Promise<Set<string>> {
    try {
        const res = await db.send(new QueryCommand({
            TableName: TABLE,
            KeyConditionExpression: "PK = :pk AND begins_with(SK, :dose)",
            ExpressionAttributeValues: { ":pk": pk, ":dose": "DOSE#" }
        }));
        return new Set((res.Items || []).map(item => item.SK.replace('DOSE#', '')));
    } catch (err) {
        console.error('Error fetching taken doses:', err);
        return new Set();
    }
}

async function getUpcomingDoses(pk: string, schedule: Schedule, takenDoses: Set<string>) {
    const now = new Date();
    const doses = [];
    
    for (let i = 0; i < 7; i++) {
        if (doses.length >= 10) break;
        
        const date = new Date(now);
        date.setDate(date.getDate() + i);
        const dayOfWeek = date.getDay();
        
        if (schedule.type === 'weekly' && schedule.daysOfWeek && !schedule.daysOfWeek.includes(dayOfWeek)) {
            continue;
        }
        
        for (const time of schedule.times) {
            if (doses.length >= 10) break;
            
            const [hours, minutes] = time.split(':').map(Number);
            const doseTime = new Date(date);
            doseTime.setHours(hours, minutes, 0, 0);
            
            if (doseTime < now) continue;
            
            const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
            const doseId = `${dateStr}_${time}`;
            const scheduledTime = `${dateStr}T${time}:00`;
            
            doses.push({
                doseId,
                scheduledTime,
                taken: takenDoses.has(doseId)
            });
        }
    }
    
    return doses;
}

function ok(body: any) {
    return { statusCode: 200, body: JSON.stringify(body), headers: CORS_HEADERS };
}
function error(msg: string, code = 400) {
    return { statusCode: code, body: JSON.stringify({ error: msg }), headers: CORS_HEADERS };
}
