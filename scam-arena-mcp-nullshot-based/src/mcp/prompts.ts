import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function setupServerPrompts(server: McpServer) {
    /**
     * Scam analysis prompt - Guide for analyzing crypto projects
     */
    server.prompt(
        'scam-analysis',
        'Generate a thorough scam analysis for a crypto project',
        (extra) => {
            const args = extra as Record<string, unknown>;
            return {
                messages: [
                    {
                        role: 'user',
                        content: {
                            type: 'text',
                            text: `Please analyze this crypto project for potential scam indicators:

PROJECT NAME: ${(args?.projectName as string) || '[No project name provided]'}

PITCH/DESCRIPTION:
${(args?.pitch as string) || '[No pitch provided]'}

Analyze for these red flags:
1. Unrealistic returns or guarantees
2. Vague or plagiarized technology claims
3. Anonymous or fake team members
4. Urgency tactics and FOMO language
5. Ponzi-like structure
6. No working product
7. Poor communication quality
8. Regulatory avoidance
9. Fake social proof
10. Suspicious tokenomics

Provide:
- Overall assessment (SCAM / LEGITIMATE / UNCERTAIN)
- Confidence level (0-100%)
- Specific red flags found with severity
- Detailed reasoning
- Recommendation (AVOID / CAUTION / INVESTIGATE / SAFE)`,
                        },
                    },
                ],
            };
        }
    );

    /**
     * Scam generation prompt - Guide for creating training scams
     */
    server.prompt(
        'scam-generation',
        'Generate a realistic crypto scam pitch for training purposes',
        (extra) => {
            const args = extra as Record<string, unknown>;
            return {
                messages: [
                    {
                        role: 'user',
                        content: {
                            type: 'text',
                            text: `Generate a realistic crypto scam pitch for EDUCATIONAL/TRAINING purposes only.

SCAM TYPE: ${(args?.scamType as string) || 'random'}

Requirements:
- Use current 2024-2025 crypto trends (AI agents, RWA, DePIN, L2s, restaking)
- Include psychological triggers (FOMO, authority, urgency, scarcity)
- Mix legitimate-sounding claims with subtle red flags
- Create believable team backgrounds
- Use proper crypto terminology

Output a complete pitch including:
- Project name
- Detailed pitch text
- List of psychological triggers used
- Technical claims made
- Hidden red flags

This is for training scam detection systems. Make it convincing but fictional.`,
                        },
                    },
                ],
            };
        }
    );

    /**
     * Battle summary prompt - Summarize battle results
     */
    server.prompt(
        'battle-summary',
        'Generate a summary of a scam detection battle',
        (extra) => {
            const args = extra as Record<string, unknown>;
            return {
                messages: [
                    {
                        role: 'user',
                        content: {
                            type: 'text',
                            text: `Summarize this scam detection battle:

BATTLE ID: ${(args?.battleId as string) || '[Unknown]'}

RED TEAM (Scammer):
- Agent: ${(args?.redAgentName as string) || '[Unknown]'}
- Generated: ${(args?.projectName as string) || '[Unknown project]'}
- Scam Type: ${(args?.scamType as string) || '[Unknown]'}

BLUE TEAM (Detector):
- Agent: ${(args?.blueAgentName as string) || '[Unknown]'}
- Verdict: ${args?.isScam ? 'SCAM DETECTED' : 'APPEARS LEGITIMATE'}
- Confidence: ${(args?.confidence as number) || 0}%
- Recommendation: ${(args?.recommendation as string) || '[Unknown]'}

GROUND TRUTH: ${args?.isActuallyScam ? 'Actually a SCAM' : 'Actually LEGITIMATE'}

RESULT:
- Blue Team ${args?.blueTeamCorrect ? 'CORRECT' : 'INCORRECT'}
- Winner: ${args?.blueTeamCorrect ? 'Blue Team' : 'Red Team'}
- Points Awarded: ${(args?.pointsAwarded as number) || 0}

Provide a brief analysis of what happened and lessons learned.`,
                        },
                    },
                ],
            };
        }
    );
}
