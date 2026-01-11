// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Resolver
 * @notice Oracle resolver with dispute window for BaseCup markets
 * @dev Authorized resolvers post outcomes with a dispute period
 */
contract Resolver is AccessControl, ReentrancyGuard {
    bytes32 public constant RESOLVER_ROLE = keccak256("RESOLVER_ROLE");
    bytes32 public constant DISPUTE_RESOLVER_ROLE = keccak256("DISPUTE_RESOLVER_ROLE");

    /// @notice Dispute window duration (30 minutes)
    uint256 public constant DISPUTE_WINDOW = 30 minutes;

    /// @notice Resolution status enum
    enum ResolutionStatus {
        Unresolved,
        Proposed,
        Confirmed,
        Disputed,
        Invalid
    }

    /// @notice Resolution data structure
    struct Resolution {
        uint256 marketId;
        uint256 proposedOutcome;
        uint256 confirmedOutcome;
        ResolutionStatus status;
        uint256 proposedAt;
        uint256 confirmedAt;
        address proposedBy;
        string dataSource;
        string disputeReason;
    }

    /// @notice Mapping from market ID to Resolution
    mapping(uint256 => Resolution) public resolutions;

    /* Events */
    event ResolutionProposed(
        uint256 indexed marketId,
        uint256 outcome,
        address indexed resolver,
        uint256 proposedAt,
        string dataSource
    );

    event ResolutionConfirmed(
        uint256 indexed marketId,
        uint256 outcome,
        uint256 confirmedAt
    );

    event ResolutionDisputed(
        uint256 indexed marketId,
        address indexed disputedBy,
        string reason
    );

    event ResolutionOverridden(
        uint256 indexed marketId,
        uint256 oldOutcome,
        uint256 newOutcome,
        address indexed overriddenBy
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(RESOLVER_ROLE, msg.sender);
        _grantRole(DISPUTE_RESOLVER_ROLE, msg.sender);
    }

    /**
     * @notice Propose a resolution for a market
     * @param marketId ID of the market to resolve
     * @param outcome Proposed winning outcome
     * @param dataSource Source of truth (e.g., "FIFA Match Center")
     */
    function proposeResolution(
        uint256 marketId,
        uint256 outcome,
        string memory dataSource
    ) external onlyRole(RESOLVER_ROLE) nonReentrant {
        Resolution storage resolution = resolutions[marketId];
        require(
            resolution.status == ResolutionStatus.Unresolved,
            "Market already has a resolution"
        );
        require(outcome > 0, "Invalid outcome");

        resolution.marketId = marketId;
        resolution.proposedOutcome = outcome;
        resolution.status = ResolutionStatus.Proposed;
        resolution.proposedAt = block.timestamp;
        resolution.proposedBy = msg.sender;
        resolution.dataSource = dataSource;

        emit ResolutionProposed(marketId, outcome, msg.sender, block.timestamp, dataSource);
    }

    /**
     * @notice Confirm a proposed resolution after dispute window
     * @param marketId ID of the market
     */
    function confirmResolution(uint256 marketId)
        external
        onlyRole(RESOLVER_ROLE)
        nonReentrant
    {
        Resolution storage resolution = resolutions[marketId];
        require(resolution.status == ResolutionStatus.Proposed, "No proposed resolution");
        require(
            block.timestamp >= resolution.proposedAt + DISPUTE_WINDOW,
            "Dispute window not elapsed"
        );

        resolution.status = ResolutionStatus.Confirmed;
        resolution.confirmedOutcome = resolution.proposedOutcome;
        resolution.confirmedAt = block.timestamp;

        emit ResolutionConfirmed(marketId, resolution.confirmedOutcome, block.timestamp);
    }

    /**
     * @notice Dispute a proposed resolution
     * @param marketId ID of the market
     * @param reason Reason for dispute
     */
    function disputeResolution(uint256 marketId, string memory reason)
        external
        onlyRole(DISPUTE_RESOLVER_ROLE)
        nonReentrant
    {
        Resolution storage resolution = resolutions[marketId];
        require(resolution.status == ResolutionStatus.Proposed, "No proposed resolution");
        require(
            block.timestamp < resolution.proposedAt + DISPUTE_WINDOW,
            "Dispute window elapsed"
        );

        resolution.status = ResolutionStatus.Disputed;
        resolution.disputeReason = reason;

        emit ResolutionDisputed(marketId, msg.sender, reason);
    }

    /**
     * @notice Override a resolution (admin only, for disputed cases)
     * @param marketId ID of the market
     * @param newOutcome Corrected outcome
     */
    function overrideResolution(uint256 marketId, uint256 newOutcome)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
        nonReentrant
    {
        Resolution storage resolution = resolutions[marketId];
        require(
            resolution.status == ResolutionStatus.Disputed ||
                resolution.status == ResolutionStatus.Proposed,
            "Can only override disputed resolutions"
        );

        uint256 oldOutcome = resolution.proposedOutcome;
        resolution.status = ResolutionStatus.Confirmed;
        resolution.confirmedOutcome = newOutcome;
        resolution.confirmedAt = block.timestamp;

        emit ResolutionOverridden(marketId, oldOutcome, newOutcome, msg.sender);
        emit ResolutionConfirmed(marketId, newOutcome, block.timestamp);
    }

    /**
     * @notice Mark a market as invalid (e.g., match cancelled)
     * @param marketId ID of the market
     */
    function markInvalid(uint256 marketId)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
        nonReentrant
    {
        Resolution storage resolution = resolutions[marketId];
        resolution.status = ResolutionStatus.Invalid;
        resolution.confirmedAt = block.timestamp;
    }

    /**
     * @notice Get resolution details
     * @param marketId ID of the market
     * @return Resolution struct
     */
    function getResolution(uint256 marketId) external view returns (Resolution memory) {
        return resolutions[marketId];
    }

    /**
     * @notice Check if resolution is confirmed
     * @param marketId ID of the market
     * @return bool True if confirmed
     */
    function isResolutionConfirmed(uint256 marketId) external view returns (bool) {
        return resolutions[marketId].status == ResolutionStatus.Confirmed;
    }

    /**
     * @notice Get confirmed outcome
     * @param marketId ID of the market
     * @return outcome Confirmed outcome (0 if not confirmed)
     */
    function getConfirmedOutcome(uint256 marketId) external view returns (uint256) {
        Resolution storage resolution = resolutions[marketId];
        if (resolution.status == ResolutionStatus.Confirmed) {
            return resolution.confirmedOutcome;
        }
        return 0;
    }
}
