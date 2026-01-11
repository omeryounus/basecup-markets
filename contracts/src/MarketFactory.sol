// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MarketFactory
 * @notice Creates and manages prediction markets for BaseCup
 * @dev Uses AccessControl for market creator permissions
 */
contract MarketFactory is AccessControl, ReentrancyGuard {
    bytes32 public constant MARKET_CREATOR_ROLE = keccak256("MARKET_CREATOR_ROLE");
    bytes32 public constant RESOLVER_ROLE = keccak256("RESOLVER_ROLE");

    /// @notice Market counter for unique IDs
    uint256 public marketCount;

    /// @notice Market metadata structure
    struct Market {
        uint256 id;
        string title;
        string description;
        string resolutionRules;
        uint8 outcomeCount;
        uint256 closeTime;
        uint256 resolvedOutcome; // 0 = unresolved, 1+ = outcome index
        uint256 resolutionTime;
        address marketContract;
        bool isResolved;
    }

    /// @notice Mapping from market ID to Market
    mapping(uint256 => Market) public markets;

    /// @notice Fixture ID to market IDs (for querying markets by match)
    mapping(string => uint256[]) public fixtureMarkets;

    /* Events */
    event MarketCreated(
        uint256 indexed marketId,
        string title,
        uint8 outcomeCount,
        uint256 closeTime,
        address marketContract
    );

    event MarketResolved(
        uint256 indexed marketId,
        uint256 outcome,
        uint256 timestamp
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MARKET_CREATOR_ROLE, msg.sender);
        _grantRole(RESOLVER_ROLE, msg.sender);
    }

    /**
     * @notice Create a new binary or multi-outcome market
     * @param title Market title (e.g., "Argentina vs France - Winner")
     * @param description Detailed market description
     * @param resolutionRules How the market resolves
     * @param outcomeCount Number of outcomes (2 for binary, 3+ for multi)
     * @param closeTime Unix timestamp when market closes
     * @param fixtureId External fixture ID for grouping
     * @param marketContract Address of the deployed market contract
     * @return marketId The ID of the created market
     */
    function createMarket(
        string memory title,
        string memory description,
        string memory resolutionRules,
        uint8 outcomeCount,
        uint256 closeTime,
        string memory fixtureId,
        address marketContract
    ) external onlyRole(MARKET_CREATOR_ROLE) nonReentrant returns (uint256) {
        require(outcomeCount >= 2, "Must have at least 2 outcomes");
        require(closeTime > block.timestamp, "Close time must be in future");
        require(marketContract != address(0), "Invalid market contract");

        marketCount++;
        uint256 marketId = marketCount;

        markets[marketId] = Market({
            id: marketId,
            title: title,
            description: description,
            resolutionRules: resolutionRules,
            outcomeCount: outcomeCount,
            closeTime: closeTime,
            resolvedOutcome: 0,
            resolutionTime: 0,
            marketContract: marketContract,
            isResolved: false
        });

        fixtureMarkets[fixtureId].push(marketId);

        emit MarketCreated(marketId, title, outcomeCount, closeTime, marketContract);

        return marketId;
    }

    /**
     * @notice Resolve a market with the winning outcome
     * @param marketId ID of the market to resolve
     * @param outcome Winning outcome (1-indexed)
     */
    function resolveMarket(uint256 marketId, uint256 outcome)
        external
        onlyRole(RESOLVER_ROLE)
        nonReentrant
    {
        Market storage market = markets[marketId];
        require(!market.isResolved, "Market already resolved");
        require(block.timestamp >= market.closeTime, "Market not closed yet");
        require(outcome > 0 && outcome <= market.outcomeCount, "Invalid outcome");

        market.isResolved = true;
        market.resolvedOutcome = outcome;
        market.resolutionTime = block.timestamp;

        emit MarketResolved(marketId, outcome, block.timestamp);
    }

    /**
     * @notice Get market details
     * @param marketId ID of the market
     * @return Market struct
     */
    function getMarket(uint256 marketId) external view returns (Market memory) {
        return markets[marketId];
    }

    /**
     * @notice Get all markets for a fixture
     * @param fixtureId Fixture identifier
     * @return Array of market IDs
     */
    function getFixtureMarkets(string memory fixtureId) external view returns (uint256[] memory) {
        return fixtureMarkets[fixtureId];
    }

    /**
     * @notice Check if market is closed for trading
     * @param marketId ID of the market
     * @return bool True if closed
     */
    function isMarketClosed(uint256 marketId) external view returns (bool) {
        return block.timestamp >= markets[marketId].closeTime;
    }
}
