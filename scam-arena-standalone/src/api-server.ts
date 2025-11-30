import 'dotenv/config';
import http from 'http';
import { v4 as uuidv4 } from 'uuid';
import { ScamArenaDatabase } from './lib/database.js';
import { RedTeamAgent } from './agents/RedTeamAgent.js';
import { BlueTeamAgent } from './agents/BlueTeamAgent.js';
import { BattleOrchestrator } from './agents/BattleOrchestrator.js';
import type { Agent, AgentType, ScamType } from './lib/schema.js';
import { AgentTypeSchema, ScamTypeSchema, ScamPitchSchema } from './lib/schema.js';

const PORT = process.env.PORT || 3001;
const db = new ScamArenaDatabase();
const orchestrator = new BattleOrchestrator(db);

// CORS headers
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
};

function jsonResponse(res: http.ServerResponse, data: unknown, status = 200) {
    res.writeHead(status, corsHeaders);
    res.end(JSON.stringify(data));
}

function errorResponse(res: http.ServerResponse, message: string, status = 400) {
    res.writeHead(status, corsHeaders);
    res.end(JSON.stringify({ error: message }));
}

async function parseBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
    return new Promise((resolve) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                resolve({});
            }
        });
    });
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const path = url.pathname;
    const method = req.method;

    // Handle CORS preflight
    if (method === 'OPTIONS') {
        res.writeHead(204, corsHeaders);
        res.end();
        return;
    }

    try {
        // ==================== Agents ====================
        if (path === '/api/agents' && method === 'GET') {
            const type = url.searchParams.get('type') as AgentType | null;
            const agents = db.getAgents(type || undefined);
            return jsonResponse(res, { agents });
        }

        if (path === '/api/agents' && method === 'POST') {
            const body = await parseBody(req);
            const typeResult = AgentTypeSchema.safeParse(body.type);
            if (!typeResult.success) {
                return errorResponse(res, 'Invalid agent type');
            }
            const now = new Date().toISOString();
            const agent: Agent = {
                id: uuidv4(),
                name: String(body.name || `Agent-${Date.now()}`),
                type: typeResult.data,
                wins: 0,
                losses: 0,
                points: 0,
                accuracy: 0,
                created_at: now,
                updated_at: now,
            };
            db.createAgent(agent);
            return jsonResponse(res, { agent }, 201);
        }

        // ==================== Battles ====================
        if (path === '/api/battle/start' && method === 'POST') {
            const body = await parseBody(req);
            const scamTypeResult = body.scamType ? ScamTypeSchema.safeParse(body.scamType) : null;
            const battle = await orchestrator.startBattle(
                String(body.redAgentId),
                String(body.blueAgentId),
                scamTypeResult?.success ? scamTypeResult.data : undefined
            );
            return jsonResponse(res, { battle, scamPitch: battle.scam_pitch });
        }

        if (path === '/api/battle/resolve' && method === 'POST') {
            const body = await parseBody(req);
            const battle = await orchestrator.resolveBattle(String(body.battleId));
            return jsonResponse(res, {
                battle,
                detectionResult: battle.detection_result,
                blueTeamCorrect: battle.blue_team_correct,
                pointsAwarded: battle.points_awarded,
            });
        }

        if (path === '/api/battle/history' && method === 'GET') {
            const limit = parseInt(url.searchParams.get('limit') || '20');
            const battles = db.getBattleHistory(limit);
            return jsonResponse(res, { battles });
        }

        // ==================== Generate & Analyze ====================
        if (path === '/api/generate' && method === 'POST') {
            const body = await parseBody(req);
            const agentId = String(body.agentId);
            const agent = db.getAgentById(agentId);
            if (!agent) return errorResponse(res, 'Agent not found', 404);
            if (agent.type !== 'red_team') return errorResponse(res, 'Not a Red Team agent');

            const scamTypeResult = body.scamType ? ScamTypeSchema.safeParse(body.scamType) : null;
            const redTeamAgent = new RedTeamAgent(agentId);
            const pitch = await redTeamAgent.generateScamPitch(
                scamTypeResult?.success ? scamTypeResult.data : undefined
            );
            return jsonResponse(res, { pitch });
        }

        if (path === '/api/analyze' && method === 'POST') {
            const body = await parseBody(req);
            const agentId = String(body.agentId);
            const agent = db.getAgentById(agentId);
            if (!agent) return errorResponse(res, 'Agent not found', 404);
            if (agent.type !== 'blue_team') return errorResponse(res, 'Not a Blue Team agent');

            const pitchResult = ScamPitchSchema.safeParse(body.pitch);
            if (!pitchResult.success) return errorResponse(res, 'Invalid pitch format');

            const blueTeamAgent = new BlueTeamAgent(agentId);
            const result = await blueTeamAgent.analyzePitch(pitchResult.data);
            return jsonResponse(res, { result });
        }

        // ==================== Leaderboard ====================
        if (path === '/api/leaderboard' && method === 'GET') {
            const agents = db.getAgents();
            const leaderboard = agents.map((agent, index) => {
                const totalGames = agent.wins + agent.losses;
                const winRate = totalGames > 0 ? (agent.wins / totalGames) * 100 : 0;
                return { ...agent, rank: index + 1, winRate };
            });
            return jsonResponse(res, { leaderboard });
        }

        // 404
        return errorResponse(res, 'Not found', 404);
    } catch (error) {
        console.error('API Error:', error);
        return errorResponse(res, error instanceof Error ? error.message : 'Internal error', 500);
    }
});

server.listen(PORT, () => {
    console.log(`🚀 ScamArena API Server running at http://localhost:${PORT}`);
    console.log(`📊 Database: ${process.env.DATABASE_PATH || './data/scam-arena.db'}`);
});
