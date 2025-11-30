import { v4 as uuidv4 } from 'uuid';
import { ScamArenaRepository } from '../lib/repository';
import { RedTeamAgent } from './RedTeamAgent';
import { BlueTeamAgent } from './BlueTeamAgent';
import { Battle, DetectionResult, ScamType } from '../lib/schema';

/**
 * Battle Orchestrator - Coordinates battles between Red and Blue Team agents
 */
export class BattleOrchestrator {
    private repository: ScamArenaRepository;
    private env: Env;

    constructor(repository: ScamArenaRepository, env: Env) {
        this.repository = repository;
        this.env = env;
    }

    /**
     * Calculate points based on confidence and correctness
     * Correct Blue Team: 10 + floor(confidence / 10)
     * Incorrect Blue Team: 10 (to Red Team)
     */
    calculatePoints(confidence: number, isCorrect: boolean): number {
        const basePoints = 10;
        if (isCorrect) {
            const confidenceBonus = Math.floor(confidence / 10);
            return basePoints + confidenceBonus;
        }
        return basePoints;
    }

    /**
     * Determine the winner based on Blue Team's prediction accuracy
     */
    determineWinner(
        battle: Battle,
        detectionResult: DetectionResult
    ): { winnerId: string; blueTeamCorrect: boolean } {
        const blueTeamCorrect = detectionResult.isScam === battle.is_actually_scam;
        const winnerId = blueTeamCorrect
            ? battle.blue_agent_id
            : battle.red_agent_id;
        return { winnerId, blueTeamCorrect };
    }

    /**
     * Start a new battle between Red and Blue Team agents
     */
    async startBattle(
        redAgentId: string,
        blueAgentId: string,
        scamType?: ScamType
    ): Promise<Battle> {
        // Verify both agents exist
        const redAgent = await this.repository.getAgentById(redAgentId);
        const blueAgent = await this.repository.getAgentById(blueAgentId);

        if (!redAgent) {
            throw new Error(`Red Team agent not found: ${redAgentId}`);
        }
        if (!blueAgent) {
            throw new Error(`Blue Team agent not found: ${blueAgentId}`);
        }
        if (redAgent.type !== 'red_team') {
            throw new Error(`Agent ${redAgentId} is not a Red Team agent`);
        }
        if (blueAgent.type !== 'blue_team') {
            throw new Error(`Agent ${blueAgentId} is not a Blue Team agent`);
        }

        // Generate scam pitch using Red Team agent
        const redTeamAgent = new RedTeamAgent(redAgentId, this.env);
        const scamPitch = await redTeamAgent.generateScamPitch(scamType);

        // Randomly decide if this is actually a scam (80% scam, 20% legitimate)
        const isActuallyScam = Math.random() < 0.8;

        // Create battle record
        const battle: Battle = {
            id: uuidv4(),
            red_agent_id: redAgentId,
            blue_agent_id: blueAgentId,
            status: 'pending',
            scam_pitch: scamPitch,
            detection_result: null,
            is_actually_scam: isActuallyScam,
            blue_team_correct: null,
            winner_id: null,
            points_awarded: null,
            created_at: new Date().toISOString(),
            resolved_at: null,
        };

        await this.repository.createBattle(battle);
        return battle;
    }

    /**
     * Resolve a battle - Blue Team analyzes and winner is determined
     */
    async resolveBattle(battleId: string): Promise<Battle> {
        // Get the battle
        const battle = await this.repository.getBattleById(battleId);
        if (!battle) {
            throw new Error(`Battle not found: ${battleId}`);
        }
        if (battle.status === 'resolved') {
            throw new Error(`Battle already resolved: ${battleId}`);
        }

        // Update status to analyzing
        await this.repository.updateBattle({
            id: battleId,
            status: 'analyzing',
        });

        // Blue Team analyzes the pitch
        const blueTeamAgent = new BlueTeamAgent(battle.blue_agent_id, this.env);
        const detectionResult = await blueTeamAgent.analyzePitch(battle.scam_pitch);

        // Determine winner
        const { winnerId, blueTeamCorrect } = this.determineWinner(
            battle,
            detectionResult
        );

        // Calculate points
        const pointsAwarded = this.calculatePoints(
            detectionResult.confidence,
            blueTeamCorrect
        );

        // Update battle with results
        const resolvedAt = new Date().toISOString();
        await this.repository.updateBattle({
            id: battleId,
            status: 'resolved',
            detection_result: detectionResult,
            blue_team_correct: blueTeamCorrect,
            winner_id: winnerId,
            points_awarded: pointsAwarded,
            resolved_at: resolvedAt,
        });

        // Update agent stats
        if (blueTeamCorrect) {
            await this.repository.updateAgentStats(
                battle.blue_agent_id,
                true,
                pointsAwarded
            );
            await this.repository.updateAgentStats(battle.red_agent_id, false, 0);
        } else {
            await this.repository.updateAgentStats(
                battle.red_agent_id,
                true,
                pointsAwarded
            );
            await this.repository.updateAgentStats(battle.blue_agent_id, false, 0);
        }

        // Return updated battle
        return (await this.repository.getBattleById(battleId))!;
    }
}
