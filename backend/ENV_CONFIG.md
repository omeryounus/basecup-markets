# Environment variables for BaseCup Markets backend

# Server
PORT=3001
NODE_ENV=development

# Database (PostgreSQL)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=basecup_markets
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_URL=redis://localhost:6379

# Base RPC (for contract interactions)
BASE_RPC_URL=https://mainnet.base.org
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# Contracts (update after deployment)
MARKET_FACTORY_ADDRESS=0x...
RESOLVER_ADDRESS=0x...
BADGES_ADDRESS=0x...

# API Keys (optional for MVP)
ONCHAINKIT_API_KEY=your_api_key_here
NOTIFICATION_WEBHOOK_URL=https://your-webhook-url.com
