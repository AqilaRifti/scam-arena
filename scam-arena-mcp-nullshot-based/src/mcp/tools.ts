import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { ScamArenaRepository } from '../lib/repository';
import { RedTeamAgent } from '../agents/RedTeamAgent';
import { BlueTeamAgent } from '../agents/BlueTeamAgent';
import { BattleOrchestrator } from '../agents/BattleOrchestrator';
import {
    Agent,
    AgentTypeSchema,
    ScamTypeSchema,
    ScamPitchSchema,
} from '../lib/schema';

export function setupServerTools(
    server: McpServer,
    repository: ScamArenaRepository,
    env: Env
) {
    // ==================== Agent Management Tools ====================

    /**
     * Create a new agent (Red Team or Blue Team)
     */
    server.tool(
        'create_agent',
        'Create a new Red Team or Blue Team agent',
        {
            name: z.string().min(1).describe('Name of the agent'),
            type: AgentTypeSchema.describe('Type of agent: red_team or blue_team'),
        },
        async ({ name, type }) => {
            const now = new Date().toISOString();
            const agent: Agent = {
                id: uuidv4(),
                name,
                type,
                wins: 0,
                losses: 0,
                points: 0,
                accuracy: 0,
                created_at: now,
                updated_at: now,
            };

            await repository.createAgent(agent);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Agent created: ${agent.name} (${agent.type}) with ID: ${agent.id}`,
                    },
                ],
                agent,
            };
        }
    );

    /**
     * Get all agents, optionally filtered by type
     */
    server.tool(
        'get_agents',
        'Get all agents, optionally filtered by type',
        {
            type: AgentTypeSchema.optional().describe(
                'Filter by agent type: red_team or blue_team'
            ),
        },
        async ({ type }) => {
            const agents = await repository.getAgents(type);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${agents.length} agent(s)${type ? ` of type ${type}` : ''}`,
                    },
                ],
                agents,
            };
        }
    );

    // ==================== Scam Generation & Analysis Tools ====================

    /**
     * Generate a scam pitch using Red Team agent
     */
    server.tool(
        'generate_scam',
        'Generate a crypto scam pitch for training (Red Team)',
        {
            agent_id: z.string().uuid().describe('ID of the Red Team agent'),
            scam_type: ScamTypeSchema.optional().describe(
                'Type of scam to generate: ponzi, rug_pull, pump_dump, fake_ico, or phishing'
            ),
        },
        async ({ agent_id, scam_type }) => {
            const agent = await repository.getAgentById(agent_id);
            if (!agent) {
                throw new Error(`Agent not found: ${agent_id}`);
            }
            if (agent.type !== 'red_team') {
                throw new Error(`Agent ${agent_id} is not a Red Team agent`);
            }

            const redTeamAgent = new RedTeamAgent(agent_id, env);
            const pitch = await redTeamAgent.generateScamPitch(scam_type);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Generated ${pitch.scamType} scam pitch: ${pitch.projectName}`,
                    },
                ],
                pitch,
            };
        }
    );

    /**
     * Analyze a pitch for scam indicators using Blue Team agent
     */
    server.tool(
        'analyze_pitch',
        'Analyze a crypto pitch for scam indicators (Blue Team)',
        {
            agent_id: z.string().uuid().describe('ID of the Blue Team agent'),
            pitch: ScamPitchSchema.describe('The scam pitch to analyze'),
        },
        async ({ agent_id, pitch }) => {
            const agent = await repository.getAgentById(agent_id);
            if (!agent) {
                throw new Error(`Agent not found: ${agent_id}`);
            }
            if (agent.type !== 'blue_team') {
                throw new Error(`Agent ${agent_id} is not a Blue Team agent`);
            }

            const blueTeamAgent = new BlueTeamAgent(agent_id, env);
            const result = await blueTeamAgent.analyzePitch(pitch);

            return {
                content: [
                    {
                        type: 'text',
                        text: `Analysis complete: ${result.isScam ? 'SCAM DETECTED' : 'APPEARS LEGITIMATE'} (${result.confidence}% confidence) - ${result.recommendation}`,
                    },
                ],
                result,
            };
        }
    );

    // ==================== Battle Tools ====================

    /**
     * Start a battle between Red and Blue Team agents
     */
    server.tool(
        'start_battle',
        'Start a battle between Red Team and Blue Team agents',
        {
            red_agent_id: z.string().uuid().describe('ID of the Red Team agent'),
            blue_agent_id: z.string().uuid().describe('ID of the Blue Team agent'),
            scam_type: ScamTypeSchema.optional().describe(
                'Type of scam to generate for the battle'
            ),
        },
        async ({ red_agent_id, blue_agent_id, scam_type }) => {
            const orchestrator = new BattleOrchestrator(repository, env);
            const battle = await orchestrator.startBattle(
                red_agent_id,
                blue_agent_id,
                scam_type
            );

            return {
                content: [
                    {
                        type: 'text',
                        text: `Battle started: ${battle.id}\nProject: ${battle.scam_pitch.projectName}\nStatus: ${battle.status}`,
                    },
                ],
                battle,
            };
        }
    );

    /**
     * Resolve a battle - Blue Team analyzes and winner is determined
     */
    server.tool(
        'resolve_battle',
        'Resolve a pending battle - Blue Team analyzes and winner is determined',
        {
            battle_id: z.string().uuid().describe('ID of the battle to resolve'),
        },
        async ({ battle_id }) => {
            const orchestrator = new BattleOrchestrator(repository, env);
            const battle = await orchestrator.resolveBattle(battle_id);

            const winner = battle.blue_team_correct ? 'Blue Team' : 'Red Team';

            return {
                content: [
                    {
                        type: 'text',
                        text: `Battle resolved!\nWinner: ${winner}\nBlue Team ${battle.blue_team_correct ? 'correctly' : 'incorrectly'} identified the pitch\nPoints awarded: ${battle.points_awarded}`,
                    },
                ],
                battle,
            };
        }
    );

    /**
     * Get battle by ID
     */
    server.tool(
        'get_battle',
        'Get a battle by ID',
        {
            battle_id: z.string().uuid().describe('ID of the battle'),
        },
        async ({ battle_id }) => {
            const battle = await repository.getBattleById(battle_id);
            if (!battle) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Battle not found: ${battle_id}`,
                        },
                    ],
                };
            }

            return {
                content: [
                    {
                        type: 'text',
                        text: `Battle ${battle.id}: ${battle.status}`,
                    },
                ],
                battle,
            };
        }
    );
}
