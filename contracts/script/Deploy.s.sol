// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/MarketFactory.sol";
import "../src/BinaryMarket.sol";
import "../src/Resolver.sol";
import "../src/Badges.sol";

/**
 * @title Deploy script for BaseCup Markets contracts
 * @notice Deploys all core contracts to Base
 * Usage: forge script script/Deploy.s.sol --rpc-url <RPC_URL> --broadcast --verify
 */
contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying contracts with address:", deployer);
        console.log("Deployer balance:", deployer.balance);

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy MarketFactory
        MarketFactory marketFactory = new MarketFactory();
        console.log("MarketFactory deployed to:", address(marketFactory));

        // 2. Deploy Resolver
        Resolver resolver = new Resolver();
        console.log("Resolver deployed to:", address(resolver));

        // 3. Deploy Badges
        Badges badges = new Badges();
        console.log("Badges deployed to:", address(badges));

        // 4. Example: Deploy a BinaryMarket (optional)
        // In production, this is done via MarketFactory.createMarket()
        uint256 sampleCloseTime = block.timestamp + 7 days;
        BinaryMarket sampleMarket = new BinaryMarket(
            1, // marketId
            sampleCloseTime,
            10000 ether // initial liquidity
        );
        console.log("Sample BinaryMarket deployed to:", address(sampleMarket));

        // Grant roles (optional - for production setup)
        // marketFactory.grantRole(marketFactory.MARKET_CREATOR_ROLE(), deployer);
        // resolver.grantRole(resolver.RESOLVER_ROLE(), deployer);

        vm.stopBroadcast();

        console.log("\n=== Deployment Summary ===");
        console.log("MarketFactory:", address(marketFactory));
        console.log("Resolver:", address(resolver));
        console.log("Badges:", address(badges));
        console.log("Sample Market:", address(sampleMarket));
    }
}
