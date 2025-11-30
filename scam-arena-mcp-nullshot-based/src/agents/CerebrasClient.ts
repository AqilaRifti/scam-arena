import Cerebras from '@cerebras/cerebras_cloud_sdk';

export interface Message {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface ChatOptions {
    temperature?: number;
    maxTokens?: number;
}

/**
 * Load-balanced Cerebras client with round-robin API key rotation
 */
export class CerebrasLoadBalancer {
    private apiKeys: string[];
    private currentKeyIndex: number = 0;

    constructor(env: Env) {
        // Load all valid API keys from environment
        this.apiKeys = [
            env.CEREBRAS_API_KEY_1,
            env.CEREBRAS_API_KEY_2,
            env.CEREBRAS_API_KEY_3,
            env.CEREBRAS_API_KEY_4,
            env.CEREBRAS_API_KEY_5,
            env.CEREBRAS_API_KEY_6,
            env.CEREBRAS_API_KEY_7,
            env.CEREBRAS_API_KEY_8,
        ].filter((key): key is string => typeof key === 'string' && key.startsWith('csk-'));

        if (this.apiKeys.length === 0) {
            throw new Error('No valid Cerebras API keys found. Keys must start with "csk-"');
        }
    }

    /**
     * Get the next API key using round-robin rotation
     */
    private getNextKey(): string {
        const key = this.apiKeys[this.currentKeyIndex];
        this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
        return key;
    }

    /**
     * Get the current key index (for testing)
     */
    getCurrentKeyIndex(): number {
        return this.currentKeyIndex;
    }

    /**
     * Get the number of available keys (for testing)
     */
    getKeyCount(): number {
        return this.apiKeys.length;
    }

    /**
     * Send a chat completion request to Cerebras
     */
    async chat(messages: Message[], options?: ChatOptions): Promise<string> {
        const apiKey = this.getNextKey();
        const cerebras = new Cerebras({ apiKey });

        try {
            // Convert messages to the format expected by Cerebras SDK
            const formattedMessages = messages.map((msg) => {
                if (msg.role === 'system') {
                    return { role: 'system' as const, content: msg.content };
                } else if (msg.role === 'user') {
                    return { role: 'user' as const, content: msg.content };
                } else {
                    return { role: 'assistant' as const, content: msg.content };
                }
            });

            const response = await cerebras.chat.completions.create({
                messages: formattedMessages,
                model: 'qwen-3-235b-a22b-instruct-2507',
                stream: false,
                max_completion_tokens: options?.maxTokens || 4096,
                temperature: options?.temperature || 0.6,
                top_p: 0.95,
            });

            // Type assertion for the response
            const completion = response as { choices: Array<{ message?: { content?: string } }> };
            return completion.choices[0]?.message?.content || '';
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Cerebras API error:', error);
            throw new Error(
                `Failed to get AI response: ${error instanceof Error ? error.message : String(error)}`
            );
        }
    }
}
