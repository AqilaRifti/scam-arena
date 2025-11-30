import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ScamArenaRepository } from '../lib/repository';

export function setupServerResources(
    server: McpServer,
    repository: ScamArenaRepository
) {
    /**
     * Leaderboard resource - Agent rankings by points
     */
    server.resource(
        'leaderboard',
        'resource://leaderboard',
        async (uri: URL) => {
            const agents = await repository.getAgents();

            const leaderboard = agents.map((agent, index) => {
                const totalGames = agent.wins + agent.losses;
                const winRate =
                    totalGames > 0
                        ? ((agent.wins / totalGames) * 100).toFixed(1)
                        : '0.0';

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
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(leaderboard, null, 2),
                    },
                ],
            };
        }
    );

    /**
     * Battle history resource - Recent resolved battles
     */
    server.resource(
        'battle-history',
        'resource://battle-history',
        async (uri: URL) => {
            const battles = await repository.getBattleHistory(20);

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
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(history, null, 2),
                    },
                ],
            };
        }
    );

    /**
     * Scam patterns resource - Common scam patterns from battles
     */
    server.resource(
        'scam-patterns',
        'resource://scam-patterns',
        async (uri: URL) => {
            const battles = await repository.getBattleHistory(100);

            // Aggregate scam patterns
            const patterns: Record<
                string,
                { count: number; detected: number; examples: string[] }
            > = {};

            for (const battle of battles) {
                const scamType = battle.scam_pitch.scamType;
                if (!patterns[scamType]) {
                    patterns[scamType] = { count: 0, detected: 0, examples: [] };
                }
                patterns[scamType].count++;
                if (battle.blue_team_correct && battle.is_actually_scam) {
                    patterns[scamType].detected++;
                }
                if (patterns[scamType].examples.length < 3) {
                    patterns[scamType].examples.push(battle.scam_pitch.projectName);
                }
            }

            const summary = Object.entries(patterns).map(([type, data]) => ({
                scamType: type,
                totalBattles: data.count,
                detectionRate:
                    data.count > 0
                        ? `${((data.detected / data.count) * 100).toFixed(1)}%`
                        : '0%',
                examples: data.examples,
            }));

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(summary, null, 2),
                    },
                ],
            };
        }
    );
}
