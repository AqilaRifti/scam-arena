import { v4 as uuidv4 } from 'uuid';
import { ScamArenaDatabase } from '../lib/database.js';
import { RedTeamAgent } from './RedTeamAgent.js';
import { BlueTeamAgent } from './BlueTeamAgent.js';
import type { Battle, DetectionResult, ScamType } from '../lib/schema.js';

/**
 * Battle Orchestrator - Coordinates battles between Red and Blue Team agents
 */
export class BattleOrchestrator {
    private db: ScamArenaDatabase;

    constructor(db: ScamArenaDatabase) {
        this.db = db;
    }

    /**
     * Calculate points based on confidence and correctness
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
        const winnerId = blueTeamCorrect ? battle.blue_agent_id : battle.red_agent_id;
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
        const redAgent = this.db.getAgentById(redAgentId);
        const blueAgent = this.db.getAgentById(blueAgentId);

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
        console.log(`Red Team agent ${redAgent.name} generating scam pitch...`);
        const redTeamAgent = new RedTeamAgent(redAgentId);
        const scamPitch = await redTeamAgent.generateScamPitch(scamType);
        console.log(`Generated pitch: ${scamPitch.projectName} (${scamPitch.scamType})`);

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

        this.db.createBattle(battle);
        return battle;
    }

    /**
     * Resolve a battle - Blue Team analyzes and winner is determined
     */
    async resolveBattle(battleId: string): Promise<Battle> {
        // Get the battle
        const battle = this.db.getBattleById(battleId);
        if (!battle) {
            throw new Error(`Battle not found: ${battleId}`);
        }
        if (battle.status === 'resolved') {
            throw new Error(`Battle already resolved: ${battleId}`);
        }

        // Update status to analyzing
        this.db.updateBattle({ id: battleId, status: 'analyzing' });

        // Blue Team analyzes the pitch
        const blueAgent = this.db.getAgentById(battle.blue_agent_id);
        console.log(`Blue Team agent ${blueAgent?.name} analyzing pitch...`);

        const blueTeamAgent = new BlueTeamAgent(battle.blue_agent_id);
        const detectionResult = await blueTeamAgent.analyzePitch(battle.scam_pitch);

        console.log(`Analysis complete: ${detectionResult.isScam ? 'SCAM' : 'LEGITIMATE'} (${detectionResult.confidence}% confidence)`);

        // Determine winner
        const { winnerId, blueTeamCorrect } = this.determineWinner(battle, detectionResult);

        // Calculate points
        const pointsAwarded = this.calculatePoints(detectionResult.confidence, blueTeamCorrect);

        // Update battle with results
        const resolvedAt = new Date().toISOString();
        this.db.updateBattle({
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
            this.db.updateAgentStats(battle.blue_agent_id, true, pointsAwarded);
            this.db.updateAgentStats(battle.red_agent_id, false, 0);
            console.log(`Blue Team wins! +${pointsAwarded} points`);
        } else {
            this.db.updateAgentStats(battle.red_agent_id, true, pointsAwarded);
            this.db.updateAgentStats(battle.blue_agent_id, false, 0);
            console.log(`Red Team wins! +${pointsAwarded} points`);
        }

        // Return updated battle
        return this.db.getBattleById(battleId)!;
    }
}
