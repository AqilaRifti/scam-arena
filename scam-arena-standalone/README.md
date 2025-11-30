# ScamArena Standalone MCP Server

Adversarial AI agent system for crypto scam detection training. Runs anywhere with Node.js - no Cloudflare required.

## Overview

ScamArena pits Red Team agents (scam generators) against Blue Team agents (scam detectors) in a gamified battle arena. Uses Cerebras Qwen-3-235B for AI inference with load balancing.

## Features

- 🔴 **Red Team Agents**: Generate realistic crypto scam pitches
- 🔵 **Blue Team Agents**: Analyze pitches to detect scam indicators
- ⚔️ **Battle System**: Orchestrate battles with scoring and leaderboards
- 🛠️ **MCP Tools**: Standard Model Context Protocol interface
- 💾 **SQLite Storage**: Persistent local database

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file and add your Cerebras API keys
cp .env.example .env

# Run the MCP server
npm start
```

## MCP Tools

| Tool | Description |
|------|-------------|
| `create_agent` | Create a new Red or Blue Team agent |
| `get_agents` | List agents with optional type filter |
| `generate_scam` | Generate a scam pitch (Red Team) |
| `analyze_pitch` | Analyze a pitch for scams (Blue Team) |
| `start_battle` | Start a battle between agents |
| `resolve_battle` | Resolve battle and determine winner |
| `get_battle` | Get battle details by ID |

## MCP Resources

| Resource | Description |
|----------|-------------|
| `scam-arena://leaderboard` | Agent rankings by points |
| `scam-arena://battle-history` | Recent resolved battles |

## Configuration

Create a `.env` file:

```env
# Cerebras API Keys (up to 8 for load balancing)
CEREBRAS_API_KEY_1=csk-your-key-here
CEREBRAS_API_KEY_2=csk-your-key-here

# Database path (optional)
DATABASE_PATH=./data/scam-arena.db
```

## Using with MCP Clients

### Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "scam-arena": {
      "command": "npx",
      "args": ["tsx", "/path/to/scam-arena-standalone/src/index.ts"],
      "env": {
        "CEREBRAS_API_KEY_1": "csk-your-key-here"
      }
    }
  }
}
```

### MCP Inspector

```bash
npx @modelcontextprotocol/inspector npx tsx src/index.ts
```

## Example Usage

```
1. Create agents:
   - create_agent(name: "Scammer-001", type: "red_team")
   - create_agent(name: "Detector-001", type: "blue_team")

2. Start a battle:
   - start_battle(red_agent_id: "...", blue_agent_id: "...")

3. Resolve the battle:
   - resolve_battle(battle_id: "...")

4. Check leaderboard:
   - Read resource: scam-arena://leaderboard
```

## License

MIT
