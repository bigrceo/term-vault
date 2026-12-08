// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TermVault} from "../src/TermVault.sol";
contract Deploy is Script {
    function run() external {
        vm.startBroadcast();
        TermVault v = new TermVault(IERC20(0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65));
        console.log("TermVault", address(v));
        vm.stopBroadcast();
    }
}
