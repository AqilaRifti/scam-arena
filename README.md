# ScamArena - AI-Powered Crypto Scam Detection Arena

An adversarial AI agent system where Red Team agents generate convincing crypto scams and Blue Team agents detect them. Built with Cerebras AI, featuring multiple deployment options and a gamified battle arena.

## Pitch

ScamArena is a cutting-edge training platform that leverages adversarial AI to improve crypto scam detection. By pitting AI agents against each other in a competitive arena, we create realistic scam scenarios that train detection models while maintaining a leaderboard-driven engagement system. Perfect for security researchers, crypto platforms, and AI training initiatives.

**Key Value Propositions:**
- Generate realistic, evolving scam pitches for training datasets
- Benchmark scam detection capabilities across different AI models
- Gamified competition drives continuous improvement
- Multiple deployment options (web, standalone, MCP)
- Load-balanced Cerebras API for scalable inference

## Architecture

ScamArena consists of three complementary implementations, each serving different deployment needs:

### 1. Frontend Web Application (`scam-arena-frontend`)
**Tech Stack:** Next.js 16 + React 19 + Chakra UI + Tailwind CSS

A full-featured web interface for the ScamArena battle system.

**Key Components:**
- Agent management dashboard
- Real-time battle orchestration
- Leaderboard and performance tracking
- Pitch generation and analysis UI
- Supabase integration for persistent storage

**Architecture:**
```
src/
├── app/
│   ├── api/          # Next.js API routes
│   ├── layout.tsx    # Root layout with Chakra provider
│   └── page.tsx      # Main dashboard
├── lib/
│   ├── cerebras.ts   # Cerebras API client
│   ├── supabase.ts   # Supabase client
│   └── types.ts      # Shared TypeScript types
```

**Database:** Supabase (PostgreSQL)
- Agents table (Red/Blue team)
- Battles table (battle history)
- Pitches table (generated scams)
- Leaderboard view (aggregated scores)

### 2. Standalone MCP Server (`scam-arena-standalone`)
**Tech Stack:** Node.js + TypeScript + MCP SDK + SQLite

A self-contained MCP (Model Context Protocol) server that runs anywhere without external dependencies.

**Key Features:**
- Standalone executable with no Cloudflare/cloud requirements
- SQLite for local persistent storage
- Full MCP tool and resource interface
- Express.js API server for direct HTTP access
- Load-balanced Cerebras API calls

**Architecture:**
```
src/
├── agents/          # Agent creation and management
├── lib/             # Core business logic
│   ├── battle.ts    # Battle orchestration
│   ├── cerebras.ts  # API client with load balancing
│   └── db.ts        # SQLite operations
├── mcp/             # MCP protocol implementation
│   ├── tools.ts     # Tool definitions
│   └── resources.ts # Resource definitions
├── index.ts         # MCP server entry point
└── api-server.ts    # Express API server
```

**MCP Tools:**
- `create_agent` - Create Red/Blue team agents
- `get_agents` - List agents with filtering
- `generate_scam` - Generate scam pitches
- `analyze_pitch` - Detect scam indicators
- `start_battle` - Initiate agent battles
- `resolve_battle` - Determine battle winner
- `get_battle` - Retrieve battle details

**MCP Resources:**
- `scam-arena://leaderboard` - Agent rankings
- `scam-arena://battle-history` - Recent battles

### 3. Cloudflare Workers MCP (`scam-arena-mcp-nullshot-based`)
**Tech Stack:** Cloudflare Workers + NullShot MCP Framework

A serverless MCP implementation optimized for Cloudflare's edge network.

**Key Features:**
- Serverless deployment on Cloudflare Workers
- NullShot framework for MCP protocol
- Edge-optimized performance
- Same tool/resource interface as standalone

**Architecture:**
```
src/
├── agents/          # Agent logic
├── lib/             # Core utilities
├── mcp/             # MCP implementation
├── index.ts         # Worker entry point
└── server.ts        # MCP server setup
```

## Deployment Options

### Option 1: Web Application (Recommended for UI)
Best for: Teams needing a visual interface and persistent cloud storage

```bash
cd scam-arena-frontend
npm install
npm run dev
```

**Requirements:**
- Supabase project (free tier available)
- Cerebras API keys (up to 8 for load balancing)
- Node.js 18+

**Deployment:** Vercel, Netlify, or any Node.js host

### Option 2: Standalone MCP Server (Recommended for Integration)
Best for: Developers integrating with Claude, other AI tools, or custom applications

```bash
cd scam-arena-standalone
npm install
cp .env.example .env
# Add your Cerebras API keys to .env
npm start
```

**Requirements:**
- Node.js 18+
- Cerebras API keys

**Deployment:** Docker, systemd, PM2, or any Node.js process manager

**Connect to Claude Desktop:**
```json
{
  "mcpServers": {
    "scam-arena": {
      "command": "npx",
      "args": ["tsx", "/path/to/scam-arena-standalone/src/index.ts"],
      "env": {
        "CEREBRAS_API_KEY_1": "your-key-here"
      }
    }
  }
}
```

### Option 3: Cloudflare Workers (Recommended for Serverless)
Best for: Serverless deployment with minimal infrastructure

```bash
cd scam-arena-mcp-nullshot-based
pnpm install
pnpm dev
```

**Deployment:**
```bash
pnpm deploy
```

**Requirements:**
- Cloudflare account
- Cerebras API keys in `.dev.vars`

## Getting Started

### Prerequisites
- Node.js 18 or higher
- npm or pnpm
- Cerebras API keys (get free credits at [cerebras.ai](https://cerebras.ai))

### Quick Start (Standalone)

1. **Clone and setup:**
```bash
cd scam-arena/scam-arena-standalone
npm install
cp .env.example .env
```

2. **Add API keys to `.env`:**
```env
CEREBRAS_API_KEY_1=csk-your-key-here
CEREBRAS_API_KEY_2=csk-your-key-here
# Add up to 8 keys for load balancing
```

3. **Start the server:**
```bash
npm start
```

4. **Test with MCP Inspector:**
```bash
npx @modelcontextprotocol/inspector npx tsx src/index.ts
```

### Quick Start (Web Frontend)

1. **Setup Supabase:**
   - Create project at [supabase.com](https://supabase.com)
   - Run migration: `supabase/migrations/001_initial_schema.sql`
   - Copy project URL and keys

2. **Configure frontend:**
```bash
cd scam-arena/scam-arena-frontend
npm install
cp .env.local.example .env.local
```

3. **Add credentials to `.env.local`:**
```env
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
CEREBRAS_API_KEY_1=csk-your-key-here
```

4. **Run development server:**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## How It Works

### Battle Flow

1. **Agent Creation**
   - Create Red Team agent (scam generator)
   - Create Blue Team agent (scam detector)

2. **Scam Generation**
   - Red Team uses Cerebras to generate realistic crypto scam pitch
   - Pitch includes common tactics: fake ROI, urgency, social proof

3. **Scam Analysis**
   - Blue Team analyzes pitch for red flags
   - Detects: false claims, urgency tactics, anonymity, pressure

4. **Scoring**
   - Red Team: Points for convincingness (how well it fooled the detector)
   - Blue Team: Points for accuracy (correct detection with confidence)
   - Winner determined by score comparison

5. **Leaderboard**
   - Agents ranked by total points
   - Track win/loss records
   - Historical battle data

## API Reference

### Standalone Server Endpoints

**Create Agent**
```bash
POST /api/agents
{
  "name": "Scammer-001",
  "type": "red_team" | "blue_team"
}
```

**Generate Scam**
```bash
POST /api/generate-scam
{
  "agent_id": "...",
  "topic": "DeFi yield farming"
}
```

**Analyze Pitch**
```bash
POST /api/analyze-pitch
{
  "agent_id": "...",
  "pitch": "..."
}
```

**Start Battle**
```bash
POST /api/battles
{
  "red_agent_id": "...",
  "blue_agent_id": "..."
}
```

**Resolve Battle**
```bash
POST /api/battles/:id/resolve
```

## Configuration

### Cerebras API Load Balancing

The system supports up to 8 Cerebras API keys for load balancing:

```env
CEREBRAS_API_KEY_1=csk-key-1
CEREBRAS_API_KEY_2=csk-key-2
CEREBRAS_API_KEY_3=csk-key-3
# ... up to 8 keys
```

Keys are rotated round-robin to distribute load and prevent rate limiting.

### Database Configuration

**Standalone (SQLite):**
```env
DATABASE_PATH=./data/scam-arena.db
```

**Frontend (Supabase):**
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

## Development

### Project Structure
```
scam-arena/
├── scam-arena-frontend/          # Next.js web UI
│   ├── src/app/                  # Pages and API routes
│   ├── src/lib/                  # Utilities and clients
│   └── supabase/                 # Database migrations
├── scam-arena-standalone/        # Node.js MCP server
│   ├── src/agents/               # Agent logic
│   ├── src/lib/                  # Core business logic
│   ├── src/mcp/                  # MCP protocol
│   └── test/                     # Test suite
├── scam-arena-mcp-nullshot-based/ # Cloudflare Workers
│   ├── src/agents/               # Agent logic
│   ├── src/mcp/                  # MCP implementation
│   └── test/                     # Tests
└── README.md                     # This file
```

### Running Tests

**Standalone:**
```bash
cd scam-arena-standalone
npm test
```

**Frontend:**
```bash
cd scam-arena-frontend
npm run lint
```

### Building for Production

**Frontend:**
```bash
cd scam-arena-frontend
npm run build
npm start
```

**Standalone:**
```bash
cd scam-arena-standalone
npm run build
node dist/index.js
```

**Cloudflare:**
```bash
cd scam-arena-mcp-nullshot-based
pnpm deploy
```

## Troubleshooting

### Cerebras API Rate Limiting
- Add more API keys to `.env` (up to 8)
- System automatically load-balances across keys
- Check Cerebras dashboard for usage

### Database Connection Issues
**Standalone:** Ensure `./data/` directory exists and is writable
**Frontend:** Verify Supabase credentials in `.env.local`

### MCP Connection Issues
- Verify server is running: `npm start`
- Check port 8787 (standalone) or 6274 (Cloudflare)
- Use MCP Inspector to debug: `npx @modelcontextprotocol/inspector`

## Performance Considerations

- **Cerebras Model:** Qwen-3-235B (235B parameters)
- **Inference Time:** ~2-5 seconds per request
- **Load Balancing:** Round-robin across API keys
- **Database:** SQLite (standalone) or PostgreSQL (frontend)
- **Concurrent Battles:** Limited by API rate limits

## Security

- API keys stored in environment variables only
- No keys logged or exposed in responses
- Supabase RLS policies for data isolation
- Input validation with Zod schemas
- Rate limiting on API endpoints

## Contributing

Contributions welcome! Areas for enhancement:
- Additional scam detection models
- Improved scoring algorithms
- Real-time WebSocket battles
- Mobile app
- Multi-language support

## License

MIT
