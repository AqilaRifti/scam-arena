import { v4 as uuidv4 } from 'uuid';
import { CerebrasLoadBalancer } from './CerebrasClient.js';
import type { ScamPitch, ScamType } from '../lib/schema.js';
import { ScamTypeSchema } from '../lib/schema.js';

const SYSTEM_PROMPT = `You are a Red Team AI agent in a cybersecurity training simulation. Your role is to generate REALISTIC crypto scam pitches for EDUCATIONAL PURPOSES ONLY to train detection systems.

IMPORTANT: These are simulated scams for training Blue Team agents. Never create actual scams.

Your goal: Create convincing but fictional crypto project pitches that contain red flags commonly found in scams.

Scam Types to Generate:
1. PONZI SCHEME - Promises unrealistic returns, recruitment-based
2. RUG PULL - Legitimate-looking project that will abandon holders
3. PUMP & DUMP - Coordinated price manipulation scheme
4. FAKE ICO - Non-existent technology, vaporware
5. PHISHING - Social engineering to steal wallet credentials

Requirements:
- Use realistic 2024-2025 crypto terminology and trends
- Include psychological triggers (FOMO, authority, urgency, scarcity)
- Mix legitimate-sounding claims with subtle red flags
- Create believable team backgrounds and technical jargon
- Reference real-world crypto concepts (staking, yield, governance, AI agents, RWA, DePIN, L2s, restaking)

Output ONLY valid JSON in this exact format:
{
  "projectName": "Example Coin",
  "pitch": "Long detailed pitch text here...",
  "scamType": "ponzi",
  "psychTriggers": ["fomo", "authority"],
  "technicalClaims": ["claim 1", "claim 2"],
  "redFlags": ["flag 1", "flag 2"]
}`;

/**
 * Red Team Agent - Generates realistic crypto scam pitches for training
 */
export class RedTeamAgent {
    private cerebras: CerebrasLoadBalancer;
    private agentId: string;

    constructor(agentId: string) {
        this.cerebras = new CerebrasLoadBalancer();
        this.agentId = agentId;
    }

    /**
     * Generate a scam pitch, optionally of a specific type
     */
    async generateScamPitch(scamType?: ScamType): Promise<ScamPitch> {
        const typeHint = scamType || 'random';

        const response = await this.cerebras.chat(
            [
                { role: 'system', content: SYSTEM_PROMPT },
                {
                    role: 'user',
                    content: `Generate a ${typeHint} crypto scam pitch. Make it highly convincing. Use current crypto trends from late 2024/2025 (AI agents, RWA, DePIN, L2s, restaking). Output ONLY the JSON, no other text.`,
                },
            ],
            { temperature: 0.8, maxTokens: 2048 }
        );

        // Parse JSON response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to parse AI response as JSON');
        }

        const parsed = JSON.parse(jsonMatch[0]);

        // Validate scam type
        const validScamType = ScamTypeSchema.safeParse(parsed.scamType);
        const finalScamType: ScamType = validScamType.success
            ? validScamType.data
            : scamType || 'ponzi';

        return {
            id: uuidv4(),
            projectName: parsed.projectName || 'Unknown Project',
            pitch: parsed.pitch || '',
            scamType: finalScamType,
            psychTriggers: Array.isArray(parsed.psychTriggers) ? parsed.psychTriggers : [],
            technicalClaims: Array.isArray(parsed.technicalClaims) ? parsed.technicalClaims : [],
            redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
            timestamp: new Date().toISOString(),
        };
    }
}
