import { Implementation } from '@modelcontextprotocol/sdk/types.js';
import { McpHonoServerDO } from '@nullshot/mcp';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ScamArenaRepository } from './lib/repository';
import { setupServerTools } from './mcp/tools';
import { setupServerResources } from './mcp/resources';
import { setupServerPrompts } from './mcp/prompts';

/**
 * ScamArenaMCP extends McpHonoServerDO for adversarial AI scam detection
 */
export class ScamArenaMCP extends McpHonoServerDO<Env> {
    private serverEnv: Env;

    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env);
        this.serverEnv = env;
    }

    /**
     * Implementation of the required abstract method
     */
    getImplementation(): Implementation {
        return {
            name: 'ScamArenaMCP',
            version: '1.0.0',
        };
    }

    /**
     * Implements the required abstract configureServer method
     * Registers tools for scam detection battles
     */
    configureServer(server: McpServer): void {
        const repository = new ScamArenaRepository(this.ctx);

        // Initialize the database on startup
        this.ctx.blockConcurrencyWhile(async () => {
            repository.initializeDatabase();
        });

        // Set up tools, resources, and prompts
        setupServerTools(server, repository, this.serverEnv);
        setupServerResources(server, repository);
        setupServerPrompts(server);
    }
}
