-- BaseCup Markets Database Schema

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  wallet_address TEXT UNIQUE NOT NULL,
  play_credits TEXT DEFAULT '10000000000000000000000', -- 10,000 credits in wei
  premium_until TIMESTAMP,
  favorite_teams TEXT[],
  created_at TIMESTAMP DEFAULT NOW()
);

-- Fixtures table
CREATE TABLE IF NOT EXISTS fixtures (
  id TEXT PRIMARY KEY,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  kickoff_time TIMESTAMP NOT NULL,
  close_time TIMESTAMP NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'live', 'finished')),
  score JSONB,
  venue TEXT,
  stage TEXT CHECK (stage IN ('group', 'r16', 'qf', 'sf', 'final')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Markets table
CREATE TABLE IF NOT EXISTS markets (
  id SERIAL PRIMARY KEY,
  fixture_id TEXT REFERENCES fixtures(id),
  title TEXT NOT NULL,
  description TEXT,
  resolution_rules TEXT NOT NULL,
  market_type TEXT NOT NULL,
  outcome_count INTEGER NOT NULL,
  close_time TIMESTAMP NOT NULL,
  contract_address TEXT NOT NULL,
  is_resolved BOOLEAN DEFAULT false,
  resolved_outcome INTEGER,
  resolution_time TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Market liquidity (AMM state)
CREATE TABLE IF NOT EXISTS market_liquidity (
  market_id INTEGER PRIMARY KEY REFERENCES markets(id),
  liquidity_yes TEXT NOT NULL,
  liquidity_no TEXT NOT NULL,
  volume_24h TEXT DEFAULT '0',
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Trades table
CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES users(id),
  market_id INTEGER REFERENCES markets(id),
  outcome_id INTEGER NOT NULL,
  shares TEXT NOT NULL,
  entry_price TEXT NOT NULL,
  trade_type TEXT NOT NULL CHECK (trade_type IN ('buy', 'sell')),
  timestamp TIMESTAMP DEFAULT NOW()
);

-- Positions table (current holdings)
CREATE TABLE IF NOT EXISTS positions (
  user_id TEXT REFERENCES users(id),
  market_id INTEGER REFERENCES markets(id),
  outcome_id INTEGER NOT NULL,
  total_shares TEXT NOT NULL,
  avg_entry_price TEXT NOT NULL,
  PRIMARY KEY (user_id, market_id, outcome_id)
);

-- Leaderboard table
CREATE TABLE IF NOT EXISTS leaderboard (
  id SERIAL PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  wallet_address TEXT NOT NULL,
  rank INTEGER NOT NULL,
  accuracy NUMERIC(5,2) NOT NULL,
  roi NUMERIC(10,2) NOT NULL,
  streak INTEGER DEFAULT 0,
  total_trades INTEGER DEFAULT 0,
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'tournament')),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Badges table
CREATE TABLE IF NOT EXISTS badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES users(id),
  badge_type TEXT NOT NULL,
  token_id INTEGER NOT NULL,
  minted_at TIMESTAMP DEFAULT NOW(),
  metadata_uri TEXT NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_fixtures_status ON fixtures(status);
CREATE INDEX IF NOT EXISTS idx_fixtures_kickoff ON fixtures(kickoff_time);
CREATE INDEX IF NOT EXISTS idx_markets_fixture ON markets(fixture_id);
CREATE INDEX IF NOT EXISTS idx_markets_close_time ON markets(close_time);
CREATE INDEX IF NOT EXISTS idx_trades_user ON trades(user_id);
CREATE INDEX IF NOT EXISTS idx_trades_market ON trades(market_id);
CREATE INDEX IF NOT EXISTS idx_positions_user ON positions(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_period_rank ON leaderboard(period, rank);

-- Insert sample data for testing
INSERT INTO fixtures (id, home_team, away_team, kickoff_time, close_time, status, stage) VALUES
  ('wc2026_001', 'Argentina', 'France', '2026-07-19 20:00:00', '2026-07-19 19:55:00', 'scheduled', 'final'),
  ('wc2026_002', 'Brazil', 'Germany', '2026-07-17 20:00:00', '2026-07-17 19:55:00', 'scheduled', 'sf')
ON CONFLICT (id) DO NOTHING;

-- Initialize first market liquidity
INSERT INTO markets (fixture_id, title, description, resolution_rules, market_type, outcome_count, close_time, contract_address)
VALUES (
  'wc2026_001',
  'Argentina vs France - Winner',
  'Predict the winner of the World Cup 2026 Final',
  'Resolves YES if Argentina wins at full-time (90 min + stoppage). Extra time and penalties do not count.',
  'match_winner',
  2,
  '2026-07-19 19:55:00',
  '0x0000000000000000000000000000000000000000'
) ON CONFLICT DO NOTHING
RETURNING id;

-- Add liquidity for market id=1 (if it exists)
INSERT INTO market_liquidity (market_id, liquidity_yes, liquidity_no)
VALUES (1, '5000000000000000000000', '5000000000000000000000')
ON CONFLICT (market_id) DO NOTHING;
