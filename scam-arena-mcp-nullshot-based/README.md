# ScamArena MCP

Adversarial AI agent system for crypto scam detection training built on the NullShot MCP framework.

## Overview

ScamArena pits Red Team agents (scam generators) against Blue Team agents (scam detectors) in a gamified battle arena. The system uses Cerebras Qwen-3-235B for AI inference with load balancing across multiple API keys.

## Features

- 🔴 **Red Team Agents**: Generate realistic crypto scam pitches for training
- 🔵 **Blue Team Agents**: Analyze pitches to detect scam indicators
- ⚔️ **Battle System**: Orchestrate battles with scoring and leaderboards
- 🛠️ **MCP Tools**: Expose scam detection as standardized tools

## MCP Tools

- `create_agent` - Create a new Red or Blue Team agent
- `get_agents` - List agents with optional type filter
- `generate_scam` - Generate a scam pitch (Red Team)
- `analyze_pitch` - Analyze a pitch for scam indicators (Blue Team)
- `start_battle` - Start a battle between agents
- `resolve_battle` - Resolve a battle and determine winner

## Setup

1. Install dependencies:
```bash
pnpm install
```

2. Set environment variables in `.dev.vars`:
```env
CEREBRAS_API_KEY_1=csk-your-key-here
CEREBRAS_API_KEY_2=csk-your-key-here
# ... up to 8 keys for load balancing
```

3. Run development server:
```bash
pnpm dev
```

4. Connect MCP Inspector at `http://localhost:6274` to `http://localhost:8787/sse`

## Deployment

```bash
pnpm deploy
```

## License

MIT
