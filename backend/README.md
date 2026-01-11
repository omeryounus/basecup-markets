# BaseCup Markets Backend

Node.js + TypeScript backend services for BaseCup Markets prediction platform.

## Architecture

- **Fixtures Service**: Match schedule, live matches, and results
- **Markets Service**: Create and manage prediction markets
- **Trading Engine**: AMM pricing, quotes, and trade execution
- **Scoring Service**: Leaderboards, user stats, and rankings
- **Notifications**: Match reminders and resolution alerts (planned)

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (user data, markets, trades)
- **Cache**: Redis (market prices, quotes)
- **Blockchain**: Viem (Base contract interactions)
- **Cron**: node-cron (leaderboard updates)

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 7+

### Installation

```bash
cd backend
npm install
```

### Database Setup

```bash
# Create database
createdb basecup_markets

# Run schema
psql -d basecup_markets -f schema.sql
```

### Environment Variables

Copy `ENV_CONFIG.md` and create `.env`:

```env
PORT=3001
DB_HOST=localhost
DB_NAME=basecup_markets
DB_USER=postgres
DB_PASSWORD=your_password
REDIS_URL=redis://localhost:6379
```

### Running

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## API Endpoints

### Fixtures Service (`/api/fixtures`)
- `GET /upcoming` - Next 7 days of matches
- `GET /live` - Currently live matches
- `GET /:id` - Fixture details
- `GET /:id/result` - Final result

### Markets Service (`/api/markets`)
- `GET /` - List markets (filter: today, tomorrow, live)
- `GET /:id` - Market details
- `POST /create` - Create new market (admin)
- `POST /:id/resolve` - Resolve market (oracle)

### Trading Engine (`/api/trade`)
- `POST /quote` - Get buy/sell quote
- `POST /execute` - Execute trade
- `GET /history/:userId` - User trade history
- `GET /prices/:marketId` - Current market prices

### Scoring Service (`/api/scoring`)
- `GET /leaderboard?period=daily|weekly|tournament` - Leaderboard
- `GET /user/:userId` - User stats and rank

## Database Schema

### Core Tables
- `users` - User accounts and play credits
- `fixtures` - Match schedule and results
- `markets` - Prediction markets
- `market_liquidity` - AMM liquidity pools
- `trades` - Trade history
- `positions` - Current user positions
- `leaderboard` - Rankings by period
- `badges` - Achievement NFTs

See [schema.sql](./schema.sql) for full schema.

## AMM Pricing Logic

Constant-sum formula:
```typescript
price_YES = liquidityYes / (liquidityYes + liquidityNo)
price_NO = liquidityNo / (liquidityYes + liquidityNo)

// Always: price_YES + price_NO ≈ 1
```

Buy shares:
```typescript
shares = (amount - fee) / price
fee = amount * 0.005 // 0.5%
```

## Cron Jobs

Leaderboard updates:
- **Daily**: Every day at midnight
- **Weekly**: Every Monday at midnight
- **Tournament**: Every 5 minutes during World Cup

## Example Requests

### Get Upcoming Fixtures
```bash
curl http://localhost:3001/api/fixtures/upcoming
```

### Get Market Quote
```bash
curl -X POST http://localhost:3001/api/trade/quote \
  -H "Content-Type: application/json" \
  -d '{
    "marketId": 1,
    "outcomeId": 1,
    "amount": "100000000000000000000",
    "tradeType": "buy"
  }'
```

### Execute Trade
```bash
curl -X POST http://localhost:3001/api/trade/execute \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "marketId": 1,
    "outcomeId": 1,
    "shares": "100000000000000000000",
    "tradeType": "buy"
  }'
```

### Get Leaderboard
```bash
curl http://localhost:3001/api/scoring/leaderboard?period=weekly&limit=100
```

## Testing

```bash
npm test
```

## Production Deployment

### Docker (Recommended)
```bash
docker build -t basecup-backend .
docker run -p 3001:3001 basecup-backend
```

### Manual
```bash
npm run build
NODE_ENV=production node dist/index.js
```

## License
MIT
