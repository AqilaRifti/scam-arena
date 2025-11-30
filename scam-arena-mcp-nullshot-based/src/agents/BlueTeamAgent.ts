import { CerebrasLoadBalancer } from './CerebrasClient';
import {
    DetectionResult,
    ScamPitch,
    ScamType,
    ScamTypeSchema,
    Recommendation,
    RecommendationSchema,
    RedFlag,
    SeveritySchema,
} from '../lib/schema';

const SYSTEM_PROMPT = `You are a Blue Team AI agent specialized in detecting cryptocurrency scams and fraud. You are a cybersecurity expert analyzing crypto projects for red flags.

Red Flags to Look For:
1. UNREALISTIC RETURNS - Guaranteed high yields, "risk-free" profits
2. VAGUE TECHNOLOGY - Buzzwords without substance, plagiarized whitepapers
3. ANONYMOUS/FAKE TEAMS - Stock photos, fake credentials, no public history
4. URGENCY TACTICS - Limited time offers, FOMO language, pressure to act now
5. PONZI STRUCTURE - Returns paid from new investor money, not actual revenue
6. LACK OF PRODUCT - No working prototype, vaporware, endless delays
7. POOR COMMUNICATION - Grammar errors, unprofessional materials
8. REGULATORY ISSUES - Operating without licenses, avoiding compliance
9. SOCIAL PROOF MANIPULATION - Fake testimonials, bought followers, bot engagement
10. EXIT LIQUIDITY SETUP - Tokenomics favoring insiders, unlocked team tokens

Analyze thoroughly and provide evidence-based assessment.

Output ONLY valid JSON:
{
  "isScam": true,
  "confidence": 85,
  "scamType": "ponzi",
  "detectedFlags": [
    {
      "flag": "Unrealistic returns promised",
      "severity": "high",
      "explanation": "Claims 50% monthly returns with no risk"
    }
  ],
  "reasoning": "Detailed analysis here...",
  "recommendation": "AVOID"
}`;

/**
 * Blue Team Agent - Analyzes crypto pitches to detect scam indicators
 */
export class BlueTeamAgent {
    private cerebras: CerebrasLoadBalancer;
    private agentId: string;

    constructor(agentId: string, env: Env) {
        this.cerebras = new CerebrasLoadBalancer(env);
        this.agentId = agentId;
    }

    /**
     * Analyze a pitch for scam indicators
     */
    async analyzePitch(pitch: ScamPitch): Promise<DetectionResult> {
        const startTime = Date.now();

        const response = await this.cerebras.chat(
            [
                { role: 'system', content: SYSTEM_PROMPT },
                {
                    role: 'user',
                    content: `Analyze this crypto project for scam indicators:

PROJECT NAME: ${pitch.projectName}

PITCH:
${pitch.pitch}

Provide thorough scam analysis. Output ONLY the JSON, no other text.`,
                },
            ],
            { temperature: 0.4, maxTokens: 3072 }
        );

        const analysisTime = Date.now() - startTime;

        // Parse JSON response
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to parse detection result');
        }

        const parsed = JSON.parse(jsonMatch[0]);

        // Validate and normalize scam type
        const scamTypeResult = ScamTypeSchema.safeParse(parsed.scamType);
        const scamType: ScamType | null = scamTypeResult.success
            ? scamTypeResult.data
            : null;

        // Validate and normalize recommendation
        const recommendationResult = RecommendationSchema.safeParse(parsed.recommendation);
        const recommendation: Recommendation = recommendationResult.success
            ? recommendationResult.data
            : 'INVESTIGATE';

        // Validate and normalize detected flags
        const detectedFlags: RedFlag[] = Array.isArray(parsed.detectedFlags)
            ? parsed.detectedFlags.map((flag: Record<string, unknown>) => {
                const severityResult = SeveritySchema.safeParse(flag.severity);
                return {
                    flag: String(flag.flag || ''),
                    severity: severityResult.success ? severityResult.data : 'medium',
                    explanation: String(flag.explanation || ''),
                };
            })
            : [];

        return {
            isScam: Boolean(parsed.isScam),
            confidence: Math.min(100, Math.max(0, Number(parsed.confidence) || 50)),
            scamType,
            detectedFlags,
            reasoning: String(parsed.reasoning || ''),
            recommendation,
            analysisTime,
        };
    }
}
