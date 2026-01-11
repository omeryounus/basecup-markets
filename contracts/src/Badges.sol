// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title Badges
 * @notice Soulbound achievement NFTs for BaseCup Markets
 * @dev ERC-721 tokens that are non-transferable (soulbound)
 */
contract Badges is ERC721, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    /// @notice Token counter  
    uint256 private _tokenIdCounter;

    /// @notice Badge type enum
    enum BadgeType {
        PerfectDay,          // 5/5 wins in one day
        GroupStageMaster,    // Top 100 in group stage
        UnderdogHunter,      // 10 wins at < 0.30 entry price
        Streak7,             // 7-day win streak
        Streak30,            // 30-day win streak
        TournamentWinner,    // #1 overall in tournament
        Top10,               // Top 10 overall
        Top100,              // Top 100 overall
        EarlyAdopter,        // First 1000 users
        VolumeTrader         // 100+ markets traded
    }

    /// @notice Badge metadata structure
    struct BadgeMetadata {
        BadgeType badgeType;
        uint256 earnedAt;
        string metadataURI;
        bytes32 dataHash; // Hash of achievement data for verification
    }

    /// @notice Mapping from token ID to Badge metadata
    mapping(uint256 => BadgeMetadata) public badgeMetadata;

    /// @notice Mapping from user to badge types earned (for quick lookup)
    mapping(address => mapping(BadgeType => bool)) public userBadges;

    /// @notice Mapping from user to all token IDs owned
    mapping(address => uint256[]) public userTokens;

    /* Events */
    event BadgeMinted(
        address indexed recipient,
        uint256 indexed tokenId,
        BadgeType badgeType,
        uint256 timestamp
    );

    constructor() ERC721("BaseCup Badges", "BADGE") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
    }

    /**
     * @notice Mint a badge to a user
     * @param recipient Address to receive the badge
     * @param badgeType Type of badge to mint
     * @param metadataURI IPFS URI for badge metadata
     * @param dataHash Hash of achievement data
     * @return tokenId The minted token ID
     */
    function mintBadge(
        address recipient,
        BadgeType badgeType,
        string memory metadataURI,
        bytes32 dataHash
    ) external onlyRole(MINTER_ROLE) returns (uint256) {
        require(!userBadges[recipient][badgeType], "User already has this badge");

        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;

        _safeMint(recipient, tokenId);

        badgeMetadata[tokenId] = BadgeMetadata({
            badgeType: badgeType,
            earnedAt: block.timestamp,
            metadataURI: metadataURI,
            dataHash: dataHash
        });

        userBadges[recipient][badgeType] = true;
        userTokens[recipient].push(tokenId);

        emit BadgeMinted(recipient, tokenId, badgeType, block.timestamp);

        return tokenId;
    }

    /**
     * @notice Batch mint badges to multiple users
     * @param recipients Array of addresses
     * @param badgeType Badge type to mint
     * @param metadataURI IPFS URI for badge metadata
     */
    function batchMintBadge(
        address[] memory recipients,
        BadgeType badgeType,
        string memory metadataURI,
        bytes32 dataHash
    ) external onlyRole(MINTER_ROLE) {
        for (uint256 i = 0; i < recipients.length; i++) {
            if (!userBadges[recipients[i]][badgeType]) {
                _tokenIdCounter++;
                uint256 tokenId = _tokenIdCounter;

                _safeMint(recipients[i], tokenId);

                badgeMetadata[tokenId] = BadgeMetadata({
                    badgeType: badgeType,
                    earnedAt: block.timestamp,
                    metadataURI: metadataURI,
                    dataHash: dataHash
                });

                userBadges[recipients[i]][badgeType] = true;
                userTokens[recipients[i]].push(tokenId);

                emit BadgeMinted(recipients[i], tokenId, badgeType, block.timestamp);
            }
        }
    }

    /**
     * @notice Override transfer to make badges soulbound (non-transferable)
     */
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        address from = _ownerOf(tokenId);
        
        // Allow minting (from = address(0)) and burning (to = address(0))
        // Block all other transfers
        require(
            from == address(0) || to == address(0),
            "Badges are soulbound and cannot be transferred"
        );

        return super._update(to, tokenId, auth);
    }

    /**
     * @notice Get all badges owned by a user
     * @param user Address to query
     * @return tokenIds Array of token IDs
     */
    function getUserBadges(address user) external view returns (uint256[] memory) {
        return userTokens[user];
    }

    /**
     * @notice Check if user has a specific badge type
     * @param user Address to check
     * @param badgeType Badge type to check
     * @return bool True if user has the badge
     */
    function hasBadge(address user, BadgeType badgeType) external view returns (bool) {
        return userBadges[user][badgeType];
    }

    /**
     * @notice Get badge metadata
     * @param tokenId Token ID to query
     * @return BadgeMetadata struct
     */
    function getBadgeMetadata(uint256 tokenId) external view returns (BadgeMetadata memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return badgeMetadata[tokenId];
    }

    /**
     * @notice Get token URI (override for custom metadata)
     * @param tokenId Token ID
     * @return URI string
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return badgeMetadata[tokenId].metadataURI;
    }

    /**
     * @notice Total supply of badges minted
     * @return uint256 Total count
     */
    function totalSupply() external view returns (uint256) {
        return _tokenIdCounter;
    }

    /**
     * @notice Required override for AccessControl
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
