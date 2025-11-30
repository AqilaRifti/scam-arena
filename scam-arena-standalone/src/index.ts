#!/usr/bin/env node
import 'dotenv/config';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    ListResourcesRequestSchema,
    ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { v4 as uuidv4 } from 'uuid';
import { ScamArenaDatabase } from './lib/database.js';
import { RedTeamAgent } from './agents/RedTeamAgent.js';
import { BlueTeamAgent } from './agents/BlueTeamAgent.js';
import { BattleOrchestrator } from './agents/BattleOrchestrator.js';
import type { Agent, AgentType, ScamType, ScamPitch } from './lib/schema.js';
import { AgentTypeSchema, ScamTypeSchema, ScamPitchSchema } from './lib/schema.js';

// Initialize database
const db = new ScamArenaDatabase();
const orchestrator = new BattleOrchestrator(db);

// Create MCP server
const server = new Server(
    {
        name: 'scam-arena',
        version: '1.0.0',
    },
    {
        capabilities: {
            tools: {},
            resources: {},
        },
    }
);

// ==================== Tool Handlers ====================

server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'create_agent',
                description: 'Create a new Red Team or Blue Team agent',
                inputSchema: {
                    type: 'object',
                    properties: {
                        name: { type: 'string', description: 'Name of the agent' },
                        type: { type: 'string', enum: ['red_team', 'blue_team'], description: 'Type of agent' },
                    },
                    required: ['name', 'type'],
                },
            },
            {
                name: 'get_agents',
                description: 'Get all agents, optionally filtered by type',
                inputSchema: {
                    type: 'object',
                    properties: {
                        type: { type: 'string', enum: ['red_team', 'blue_team'], description: 'Filter by agent type' },
                    },
                },
            },
            {
                name: 'generate_scam',
                description: 'Generate a crypto scam pitch for training (Red Team)',
                inputSchema: {
                    type: 'object',
                    properties: {
                        agent_id: { type: 'string', description: 'ID of the Red Team agent' },
                        scam_type: { type: 'string', enum: ['ponzi', 'rug_pull', 'pump_dump', 'fake_ico', 'phishing'], description: 'Type of scam to generate' },
                    },
                    required: ['agent_id'],
                },
            },
            {
                name: 'analyze_pitch',
                description: 'Analyze a crypto pitch for scam indicators (Blue Team)',
                inputSchema: {
                    type: 'object',
                    properties: {
                        agent_id: { type: 'string', description: 'ID of the Blue Team agent' },
                        pitch: { type: 'object', description: 'The scam pitch to analyze' },
                    },
                    required: ['agent_id', 'pitch'],
                },
            },
            {
                name: 'start_battle',
                description: 'Start a battle between Red Team and Blue Team agents',
                inputSchema: {
                    type: 'object',
                    properties: {
                        red_agent_id: { type: 'string', description: 'ID of the Red Team agent' },
                        blue_agent_id: { type: 'string', description: 'ID of the Blue Team agent' },
                        scam_type: { type: 'string', enum: ['ponzi', 'rug_pull', 'pump_dump', 'fake_ico', 'phishing'], description: 'Type of scam to generate' },
                    },
                    required: ['red_agent_id', 'blue_agent_id'],
                },
            },
            {
                name: 'resolve_battle',
                description: 'Resolve a pending battle - Blue Team analyzes and winner is determined',
                inputSchema: {
                    type: 'object',
                    properties: {
                        battle_id: { type: 'string', description: 'ID of the battle to resolve' },
                    },
                    required: ['battle_id'],
                },
            },
            {
                name: 'get_battle',
                description: 'Get a battle by ID',
                inputSchema: {
                    type: 'object',
                    properties: {
                        battle_id: { type: 'string', description: 'ID of the battle' },
                    },
                    required: ['battle_id'],
                },
            },
        ],
    };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        switch (name) {
            case 'create_agent': {
                const typeResult = AgentTypeSchema.safeParse(args?.type);
                if (!typeResult.success) {
                    throw new Error('Invalid agent type. Must be "red_team" or "blue_team"');
                }
                const now = new Date().toISOString();
                const agent: Agent = {
                    id: uuidv4(),
                    name: String(args?.name || 'Unnamed Agent'),
                    type: typeResult.data,
                    wins: 0,
                    losses: 0,
                    points: 0,
                    accuracy: 0,
                    created_at: now,
                    updated_at: now,
                };
                db.createAgent(agent);
                return {
                    content: [
                        { type: 'text', text: `Agent created: ${agent.name} (${agent.type}) with ID: ${agent.id}` },
                    ],
                };
            }

            case 'get_agents': {
                const typeFilter = args?.type ? AgentTypeSchema.parse(args.type) : undefined;
                const agents = db.getAgents(typeFilter as AgentType | undefined);
                return {
                    content: [
                        { type: 'text', text: `Found ${agents.length} agent(s):\n${JSON.stringify(agents, null, 2)}` },
                    ],
                };
            }

            case 'generate_scam': {
                const agentId = String(args?.agent_id);
                const agent = db.getAgentById(agentId);
                if (!agent) throw new Error(`Agent not found: ${agentId}`);
                if (agent.type !== 'red_team') throw new Error(`Agent ${agentId} is not a Red Team agent`);

                const scamTypeResult = args?.scam_type ? ScamTypeSchema.safeParse(args.scam_type) : null;
                const scamType = scamTypeResult?.success ? scamTypeResult.data : undefined;

                const redTeamAgent = new RedTeamAgent(agentId);
                const pitch = await redTeamAgent.generateScamPitch(scamType as ScamType | undefined);
                return {
                    content: [
                        { type: 'text', text: `Generated ${pitch.scamType} scam pitch: ${pitch.projectName}\n\n${JSON.stringify(pitch, null, 2)}` },
                    ],
                };
            }

            case 'analyze_pitch': {
                const agentId = String(args?.agent_id);
                const agent = db.getAgentById(agentId);
                if (!agent) throw new Error(`Agent not found: ${agentId}`);
                if (agent.type !== 'blue_team') throw new Error(`Agent ${agentId} is not a Blue Team agent`);

                const pitchResult = ScamPitchSchema.safeParse(args?.pitch);
                if (!pitchResult.success) throw new Error('Invalid pitch format');

                const blueTeamAgent = new BlueTeamAgent(agentId);
                const result = await blueTeamAgent.analyzePitch(pitchResult.data);
                return {
                    content: [
                        { type: 'text', text: `Analysis: ${result.isScam ? 'SCAM DETECTED' : 'APPEARS LEGITIMATE'} (${result.confidence}% confidence)\n\n${JSON.stringify(result, null, 2)}` },
                    ],
                };
            }

            case 'start_battle': {
                const scamTypeResult = args?.scam_type ? ScamTypeSchema.safeParse(args.scam_type) : null;
                const battle = await orchestrator.startBattle(
                    String(args?.red_agent_id),
                    String(args?.blue_agent_id),
                    scamTypeResult?.success ? scamTypeResult.data : undefined
                );
                return {
                    content: [
                        { type: 'text', text: `Battle started: ${battle.id}\nProject: ${battle.scam_pitch.projectName}\nStatus: ${battle.status}\n\n${JSON.stringify(battle, null, 2)}` },
                    ],
                };
            }

            case 'resolve_battle': {
                const battle = await orchestrator.resolveBattle(String(args?.battle_id));
                const winner = battle.blue_team_correct ? 'Blue Team' : 'Red Team';
                return {
                    content: [
                        { type: 'text', text: `Battle resolved!\nWinner: ${winner}\nBlue Team ${battle.blue_team_correct ? 'correctly' : 'incorrectly'} identified the pitch\nPoints awarded: ${battle.points_awarded}\n\n${JSON.stringify(battle, null, 2)}` },
                    ],
                };
            }

            case 'get_battle': {
                const battle = db.getBattleById(String(args?.battle_id));
                if (!battle) {
                    return { content: [{ type: 'text', text: `Battle not found: ${args?.battle_id}` }] };
                }
                return {
                    content: [{ type: 'text', text: `Battle ${battle.id}: ${battle.status}\n\n${JSON.stringify(battle, null, 2)}` }],
                };
            }

            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    } catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
            isError: true,
        };
    }
});

// ==================== Resource Handlers ====================

server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
        resources: [
            {
                uri: 'scam-arena://leaderboard',
                name: 'Leaderboard',
                description: 'Agent rankings by points',
                mimeType: 'application/json',
            },
            {
                uri: 'scam-arena://battle-history',
                name: 'Battle History',
                description: 'Recent resolved battles',
                mimeType: 'application/json',
            },
        ],
    };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params;

    if (uri === 'scam-arena://leaderboard') {
        const agents = db.getAgents();
        const leaderboard = agents.map((agent, index) => {
            const totalGames = agent.wins + agent.losses;
            const winRate = totalGames > 0 ? ((agent.wins / totalGames) * 100).toFixed(1) : '0.0';
            return {
                rank: index + 1,
                id: agent.id,
                name: agent.name,
                type: agent.type,
                wins: agent.wins,
                losses: agent.losses,
                points: agent.points,
                winRate: `${winRate}%`,
            };
        });
        return {
            contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(leaderboard, null, 2) }],
        };
    }

    if (uri === 'scam-arena://battle-history') {
        const battles = db.getBattleHistory(20);
        const history = battles.map((battle) => ({
            id: battle.id,
            red_agent_id: battle.red_agent_id,
            blue_agent_id: battle.blue_agent_id,
            project_name: battle.scam_pitch.projectName,
            scam_type: battle.scam_pitch.scamType,
            is_actually_scam: battle.is_actually_scam,
            blue_team_correct: battle.blue_team_correct,
            winner_id: battle.winner_id,
            points_awarded: battle.points_awarded,
            confidence: battle.detection_result?.confidence,
            recommendation: battle.detection_result?.recommendation,
            created_at: battle.created_at,
            resolved_at: battle.resolved_at,
        }));
        return {
            contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(history, null, 2) }],
        };
    }

    throw new Error(`Unknown resource: ${uri}`);
});

// ==================== Start Server ====================

async function main() {
    console.error('ScamArena MCP Server starting...');
    console.error('Database initialized at:', process.env.DATABASE_PATH || './data/scam-arena.db');

    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error('ScamArena MCP Server running on stdio');
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
