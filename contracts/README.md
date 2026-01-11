# BaseCup Markets - Smart Contracts

Solidity smart contracts for World Cup 2026 prediction markets on Base blockchain.

## Contracts

### 1. MarketFactory.sol
**Purpose**: Create and manage prediction markets

**Key Functions**:
- `createMarket()` - Create new binary/multi-outcome market
- `resolveMarket()` - Mark market as resolved
- `getMarket()` - Get market details
- `getFixtureMarkets()` - Get all markets for a fixture

**Access Control**:
- `MARKET_CREATOR_ROLE` - Can create markets
- `RESOLVER_ROLE` - Can resolve markets
- `DEFAULT_ADMIN_ROLE` - Full admin access

### 2. BinaryMarket.sol
**Purpose**: Binary (YES/NO) prediction market with AMM pricing

**Features**:
- ERC-1155 outcome tokens (id=0 for NO, id=1 for YES)
- Constant-sum AMM (price_YES + price_NO ≈ 1)
- 0.5% trading fees
- Initial 50/50 liquidity pool

**Key Functions**:
- `buyShares(outcomeId, amount)` - Buy YES or NO shares
- `sellShares(outcomeId, shares)` - Sell shares back to AMM
- `getCurrentPrice(outcomeId)` - Get current market price
- `getBuyQuote()` / `getSellQuote()` - Preview trade
- `resolve(outcome)` - Resolve market (owner only)
- `claimWinnings()` - Claim winnings after resolution

**AMM Pricing**:
```solidity
// Constant-sum formula
price_YES = liquidityYes / (liquidityYes + liquidityNo)
price_NO = liquidityNo / (liquidityYes + liquidityNo)
```

### 3. Resolver.sol
**Purpose**: Oracle resolution with 30-minute dispute window

**Resolution Flow**:
1. `proposeResolution()` - Oracle proposes outcome
2. **30-minute dispute window** - Can be disputed
3. `confirmResolution()` - Confirm after dispute window
4. `disputeResolution()` - Dispute if incorrect (before window ends)
5. `overrideResolution()` - Admin can override disputed outcomes

**Status Enum**:
- `Unresolved` - No resolution yet
- `Proposed` - Resolution proposed, dispute window open
- `Confirmed` - Resolution confirmed after dispute window
- `Disputed` - Resolution was disputed
- `Invalid` - Market marked invalid (e.g., match cancelled)

### 4. Badges.sol
**Purpose**: Soulbound achievement NFTs (non-transferable)

**Badge Types**:
- `PerfectDay` - 5/5 wins in one day
- `GroupStageMaster` - Top 100 in group stage
- `UnderdogHunter` - 10 wins at < 0.30 entry price
- `Streak7` / `Streak30` - Win streaks
- `TournamentWinner` - #1 overall
- `Top10` / `Top100` - Leaderboard rankings
- `EarlyAdopter` - First 1000 users
- `VolumeTrader` - 100+ markets traded

**Key Functions**:
- `mintBadge()` - Mint badge to user (MINTER_ROLE only)
- `batchMintBadge()` - Mint same badge to multiple users
- `getUserBadges()` - Get all badges owned by user
- `hasBadge()` - Check if user has specific badge type

**Soulbound**: Badges cannot be transferred between addresses.

## Development

### Install Dependencies
```bash
forge install OpenZeppelin/openzeppelin-contracts
```

### Compile
```bash
forge build
```

### Test
```bash
forge test
# Verbose output
forge test -vv
# Specific test
forge test --match-contract BinaryMarketTest
```

### Deploy to Base Sepolia
```bash
# Set environment variables
export PRIVATE_KEY=your_private_key
export RPC_URL=https://sepolia.base.org

# Deploy
forge script script/Deploy.s.sol --rpc-url $RPC_URL --broadcast
```

### Deploy to Base Mainnet
```bash
export RPC_URL=https://mainnet.base.org
forge script script/Deploy.s.sol --rpc-url $RPC_URL --broadcast --verify
```

## Test Results

```
Ran 10 tests for BinaryMarket
✅ testInitialState
✅ testBuyYesShares
✅ testBuyNoShares
✅ testSellShares
✅ testResolveMarket
✅ testClaimWinnings
✅ testAMMPriceMovement
✅ testGetBuyQuote
✅ testGetSellQuote
✅ testMultipleUsers

All tests passed! ✅
```

## Integration with Frontend

### Example: Create Market
```typescript
import { MarketFactory } from './contracts';

const createMarket = async (fixtureId: string) => {
  const tx = await marketFactoryContract.createMarket(
    "Argentina vs France - Winner",
    "Predict the winner of this World Cup match",
    "Resolves YES if Argentina wins at full-time (90 min + stoppage). Extra time does not count.",
    2, // binary (YES/NO)
    closeTime,
    fixtureId,
    binaryMarketAddress
  );
  await tx.wait();
};
```

### Example: Buy Shares
```typescript
import { BinaryMarket } from './contracts';

const buyYesShares = async (amount: bigint) => {
  const tx = await binaryMarketContract.buyShares(
    1, // OUTCOME_YES
    amount
  );
  await tx.wait();
};
```

### Example: Get Current Price
```typescript
const price = await binaryMarketContract.getCurrentPrice(1); // YES
console.log(`YES price: ${Number(price) / 1e18}`); // Convert to decimal
```

## Security Considerations

- ✅ ReentrancyGuard on all state-changing functions
- ✅ Access control with OpenZeppelin AccessControl
- ✅ Dispute window prevents oracle manipulation
- ✅ Soulbound badges (non-transferable)
- ✅ Price bounds (0.01 - 0.99) to prevent edge cases
- ⚠️ **Production TODO**: Add real token transfers (USDC) for paid mode
- ⚠️ **Production TODO**: Implement gas optimization for batch operations

## License
MIT
