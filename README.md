# Hydromancer Order Tracker

A Node.js + TypeScript based order tracking and builder fee statistics system for Hydromancer.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Token

Copy `.env.example` to `.env.local` and set your API token:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```bash
HYDROMANCER_API_TOKEN=your_api_token_here
BUILDER_CODE=0x9b12E858dA780a96876E3018780CF0D83359b0bb
```

### 3. Test Run

```bash
# Test commission stats with mock data
npm run commission -- --start "2025-11-01" --end "2025-11-05" --mock

# Test order monitoring
npm run monitor
```

## Features

### 📊 Builder Fee Statistics

Standalone script for on-demand execution to calculate builder fee income within a specified time range.

```bash
# Query last 7 days (default)
npm run commission

# Specify time range
npm run commission -- --start "2025-11-01" --end "2025-11-05"

# Export to CSV
npm run commission -- --export csv

# Use SQLite storage
npm run commission -- --storage sqlite
```

### 📡 Order Monitoring

Long-running service that monitors builder fills and liquidation events in real-time.

Monitors two types of events:
- **Builder Fills** - All trades through the specified builder
- **Liquidations** - All user liquidations

```bash
# Monitor builder fills and liquidations
npm run monitor

# Monitor specific user
npm run monitor -- --user 0x1234567890...

# Run in background
pm2 start npm --name "order-monitor" -- run monitor
```

## Directory Structure

```
order-tracker/
├── src/                    # Source code
├── storage/                # Data storage (SQLite/JSON)
├── output/                 # Export files (CSV/JSON)
├── config.json             # Configuration file
├── .env.example            # Environment variable template
└── .env.local              # Local environment variables (git-ignored)
```

## Configuration

### Environment Variables

- `HYDROMANCER_API_TOKEN` - API Token (required)
- `BUILDER_CODE` - Builder address (optional, can be set in config.json)

### Authentication

- WebSocket: `wss://api.hydromancer.xyz/ws?token=sk_xxx`
- REST API: `Authorization: Bearer sk_xxx`

## TODO

- [ ] Implement push notifications (Telegram, Webhook)
- [ ] Add Web Dashboard

## License

MIT
