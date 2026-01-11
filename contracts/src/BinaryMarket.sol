// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title BinaryMarket
 * @notice Binary outcome market (YES/NO) with AMM pricing
 * @dev ERC-1155 tokens represent YES (id=1) and NO (id=0) shares
 */
contract BinaryMarket is ERC1155, Ownable, ReentrancyGuard {
    /* Constants */
    uint256 public constant OUTCOME_NO = 0;
    uint256 public constant OUTCOME_YES = 1;
    uint256 public constant SCALE = 1e18; // Price scale (0-1e18)
    uint256 public constant FEE_BASIS_POINTS = 50; // 0.5% fee
    uint256 public constant BASIS_POINTS = 10000;

    /* State */
    uint256 public marketId;
    uint256 public closeTime;
    bool public isResolved;
    uint256 public resolvedOutcome;
    
    // AMM liquidity pools (in wei, representing play credits)
    uint256 public liquidityYes;
    uint256 public liquidityNo;
    
    // Total shares in circulation
    uint256 public totalSharesYes;
    uint256 public totalSharesNo;

    /* Events */
    event Trade(
        address indexed user,
        uint256 indexed outcomeId,
        uint256 shares,
        uint256 price,
        uint256 timestamp,
        bool isBuy
    );

    event MarketResolved(
        uint256 indexed marketId,
        uint256 outcome,
        uint256 timestamp
    );

    event LiquidityAdded(
        uint256 amountYes,
        uint256 amountNo
    );

    constructor(
        uint256 _marketId,
        uint256 _closeTime,
        uint256 initialLiquidity
    ) ERC1155("") Ownable(msg.sender) {
        marketId = _marketId;
        closeTime = _closeTime;
        
        // Initialize AMM with 50/50 liquidity (0.50 price)
        liquidityYes = initialLiquidity / 2;
        liquidityNo = initialLiquidity / 2;
    }

    /**
     * @notice Buy outcome shares using constant-sum AMM
     * @param outcomeId 0 for NO, 1 for YES
     * @param amount Amount of play credits to spend (in wei)
     * @return shares Number of shares received
     */
    function buyShares(uint256 outcomeId, uint256 amount)
        external
        nonReentrant
        returns (uint256 shares)
    {
        require(!isResolved, "Market is resolved");
        require(block.timestamp < closeTime, "Market is closed");
        require(outcomeId == OUTCOME_YES || outcomeId == OUTCOME_NO, "Invalid outcome");
        require(amount > 0, "Amount must be > 0");

        // Calculate shares based on AMM
        uint256 price = getCurrentPrice(outcomeId);
        shares = (amount * SCALE) / price;

        // Apply fee
        uint256 fee = (amount * FEE_BASIS_POINTS) / BASIS_POINTS;
        uint256 netAmount = amount - fee;

        // Update liquidity pool
        if (outcomeId == OUTCOME_YES) {
            liquidityYes += netAmount;
            totalSharesYes += shares;
        } else {
            liquidityNo += netAmount;
            totalSharesNo += shares;
        }

        // Mint shares to user
        _mint(msg.sender, outcomeId, shares, "");

        emit Trade(msg.sender, outcomeId, shares, price, block.timestamp, true);
    }

    /**
     * @notice Sell outcome shares back to the AMM
     * @param outcomeId 0 for NO, 1 for YES
     * @param shares Number of shares to sell
     * @return payout Amount of play credits returned
     */
    function sellShares(uint256 outcomeId, uint256 shares)
        external
        nonReentrant
        returns (uint256 payout)
    {
        require(!isResolved, "Market is resolved");
        require(block.timestamp < closeTime, "Market is closed");
        require(balanceOf(msg.sender, outcomeId) >= shares, "Insufficient shares");

        // Calculate payout based on current price
        uint256 price = getCurrentPrice(outcomeId);
        payout = (shares * price) / SCALE;

        // Apply fee
        uint256 fee = (payout * FEE_BASIS_POINTS) / BASIS_POINTS;
        payout = payout - fee;

        // Update liquidity pool
        if (outcomeId == OUTCOME_YES) {
            require(liquidityYes >= payout, "Insufficient liquidity");
            liquidityYes -= payout;
            totalSharesYes -= shares;
        } else {
            require(liquidityNo >= payout, "Insufficient liquidity");
            liquidityNo -= payout;
            totalSharesNo -= shares;
        }

        // Burn shares
        _burn(msg.sender, outcomeId, shares);

        emit Trade(msg.sender, outcomeId, shares, price, block.timestamp, false);
    }

    /**
     * @notice Get current price for an outcome (constant-sum AMM)
     * @param outcomeId 0 for NO, 1 for YES
     * @return price Price in wei (0-1e18 scale)
     */
    function getCurrentPrice(uint256 outcomeId) public view returns (uint256 price) {
        uint256 totalLiquidity = liquidityYes + liquidityNo;
        
        if (totalLiquidity == 0) {
            return SCALE / 2; // Default 0.50 if no liquidity
        }

        if (outcomeId == OUTCOME_YES) {
            price = (liquidityYes * SCALE) / totalLiquidity;
        } else {
            price = (liquidityNo * SCALE) / totalLiquidity;
        }

        // Ensure price is between 0.01 and 0.99
        if (price < SCALE / 100) price = SCALE / 100;
        if (price > (99 * SCALE) / 100) price = (99 * SCALE) / 100;
    }

    /**
     * @notice Resolve the market with winning outcome
     * @param outcome Winning outcome (0 or 1)
     */
    function resolve(uint256 outcome) external onlyOwner {
        require(!isResolved, "Already resolved");
        require(block.timestamp >= closeTime, "Market not closed");
        require(outcome == OUTCOME_YES || outcome == OUTCOME_NO, "Invalid outcome");

        isResolved = true;
        resolvedOutcome = outcome;

        emit MarketResolved(marketId, outcome, block.timestamp);
    }

    /**
     * @notice Claim winnings after market resolution
     * @return payout Amount of play credits claimed
     */
    function claimWinnings() external nonReentrant returns (uint256 payout) {
        require(isResolved, "Market not resolved");

        uint256 winningShares = balanceOf(msg.sender, resolvedOutcome);
        require(winningShares > 0, "No winning shares");

        // Each winning share is worth 1 play credit
        payout = winningShares;

        // Burn winning shares
        _burn(msg.sender, resolvedOutcome, winningShares);

        // Note: In production, you'd transfer actual tokens here
        // For play credits, this would trigger off-chain balance update
    }

    /**
     * @notice Add liquidity to the AMM pool
     * @param amountYes Amount to add to YES pool
     * @param amountNo Amount to add to NO pool
     */
    function addLiquidity(uint256 amountYes, uint256 amountNo) external onlyOwner {
        liquidityYes += amountYes;
        liquidityNo += amountNo;

        emit LiquidityAdded(amountYes, amountNo);
    }

    /**
     * @notice Get quote for buying shares
     * @param outcomeId Outcome to buy
     * @param amount Amount to spend
     * @return shares Expected shares received
     * @return price Current price
     */
    function getBuyQuote(uint256 outcomeId, uint256 amount)
        external
        view
        returns (uint256 shares, uint256 price)
    {
        price = getCurrentPrice(outcomeId);
        uint256 fee = (amount * FEE_BASIS_POINTS) / BASIS_POINTS;
        uint256 netAmount = amount - fee;
        shares = (netAmount * SCALE) / price;
    }

    /**
     * @notice Get quote for selling shares
     * @param outcomeId Outcome to sell
     * @param _shares Number of shares to sell
     * @return payout Expected payout
     * @return price Current price
     */
    function getSellQuote(uint256 outcomeId, uint256 _shares)
        external
        view
        returns (uint256 payout, uint256 price)
    {
        price = getCurrentPrice(outcomeId);
        uint256 grossPayout = (_shares * price) / SCALE;
        uint256 fee = (grossPayout * FEE_BASIS_POINTS) / BASIS_POINTS;
        payout = grossPayout - fee;
    }
}
