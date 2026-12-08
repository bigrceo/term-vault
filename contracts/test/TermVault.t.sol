// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TermVault} from "../src/TermVault.sol";

contract USDC is ERC20 { constructor() ERC20("USDC","USDC") {} function decimals() public pure override returns (uint8){return 6;} function mint(address a,uint256 v) external {_mint(a,v);} }

contract TermVaultTest is Test {
    USDC usdc; TermVault v; address al = address(0xA11CE); address bob = address(0xB0B);
    function setUp() public {
        usdc = new USDC(); v = new TermVault(IERC20(address(usdc)));
        usdc.mint(address(this), 10_000e6); usdc.approve(address(v), type(uint256).max); v.fund(1_000e6);
        usdc.mint(al, 100_000e6); usdc.mint(bob, 100_000e6);
        vm.prank(al); usdc.approve(address(v), type(uint256).max);
        vm.prank(bob); usdc.approve(address(v), type(uint256).max);
    }
    function testQuote() public view {
        assertEq(v.quote(0, 10_000e6), uint256(10_000e6) * 800 * 7 days / (10_000 * 365 days)); // ~15.34 USDC
        assertEq(v.quote(1, 10_000e6), uint256(10_000e6) * 1200 * 30 days / (10_000 * 365 days)); // ~98.63 USDC
    }
    function testDepositLocksInterest() public {
        uint256 i = v.quote(1, 10_000e6);
        vm.prank(al); uint256 id = v.deposit(1, 10_000e6);
        assertEq(v.reserve(), 1_000e6 - i); assertEq(v.lockedInterest(), i); assertEq(v.lockedPrincipal(), 10_000e6);
        (address o,,uint128 it,,uint64 m,,) = v.positions(id);
        assertEq(o, al); assertEq(it, i); assertEq(m, block.timestamp + 30 days); assertTrue(v.solvent());
    }
    function testWithdrawAtMaturity() public {
        uint256 i = v.quote(0, 5_000e6);
        vm.prank(al); uint256 id = v.deposit(0, 5_000e6);
        vm.prank(al); vm.expectRevert(TermVault.NotMature.selector); v.withdraw(id);
        vm.warp(block.timestamp + 7 days);
        uint256 b = usdc.balanceOf(al);
        vm.prank(al); v.withdraw(id);
        assertEq(usdc.balanceOf(al) - b, 5_000e6 + i); assertEq(v.lockedPrincipal(), 0); assertEq(v.lockedInterest(), 0); assertEq(v.paidInterest(), i);
        vm.prank(al); vm.expectRevert(TermVault.Closed.selector); v.withdraw(id);
    }
    function testExitEarlyReturnsPrincipalOnly() public {
        uint256 i = v.quote(1, 5_000e6);
        vm.prank(al); uint256 id = v.deposit(1, 5_000e6);
        vm.warp(block.timestamp + 3 days);
        uint256 b = usdc.balanceOf(al);
        vm.prank(al); v.exitEarly(id);
        assertEq(usdc.balanceOf(al) - b, 5_000e6); assertEq(v.reserve(), 1_000e6); assertEq(v.lockedInterest(), 0); i;
    }
    function testReserveTooLow() public {
        // 30d at 12%: 1,000 USDC reserve covers ~101,388 USDC of deposits
        uint256 cap = v.capacity(1);
        assertApproxEqAbs(cap, 101_388e6, 1e6);
        vm.prank(al); v.deposit(1, 100_000e6);
        vm.prank(bob); vm.expectRevert(TermVault.ReserveTooLow.selector); v.deposit(1, 5_000e6);
    }
    function testCap() public {
        v.setTerm(0, 800, 1_000e6);
        vm.prank(al); vm.expectRevert(TermVault.CapReached.selector); v.deposit(0, 1_001e6);
        vm.prank(al); v.deposit(0, 1_000e6);
    }
    function testOnlyOwnerOfPosition() public {
        vm.prank(al); uint256 id = v.deposit(0, 1_000e6);
        vm.warp(block.timestamp + 7 days);
        vm.prank(bob); vm.expectRevert(TermVault.NotOwner.selector); v.withdraw(id);
        vm.prank(bob); vm.expectRevert(TermVault.NotOwner.selector); v.exitEarly(id);
    }
    function testOwnerCannotTouchLocked() public {
        vm.prank(al); v.deposit(1, 50_000e6);
        uint256 r = v.reserve();
        vm.expectRevert(); v.sweepReserve(r + 1);
        v.sweepReserve(r);
        assertEq(usdc.balanceOf(address(v)), v.lockedPrincipal() + v.lockedInterest());
        vm.warp(block.timestamp + 30 days);
        vm.prank(al); v.withdraw(0);
        assertEq(usdc.balanceOf(address(v)), 0);
    }
    function testRateChangeKeepsOpenPositions() public {
        uint256 i = v.quote(0, 1_000e6);
        vm.prank(al); v.deposit(0, 1_000e6);
        v.setTerm(0, 100, 250_000e6);
        (, , uint128 it, , , ,) = v.positions(0); assertEq(it, i);
        vm.expectRevert(TermVault.AprTooHigh.selector); v.setTerm(0, 5001, 1);
    }
    function testFuzzSolvent(uint96 a, uint96 b) public {
        a = uint96(bound(a, 1, 50_000e6)); b = uint96(bound(b, 1, 50_000e6));
        vm.prank(al); v.deposit(0, a); vm.prank(bob); v.deposit(1, b);
        assertTrue(v.solvent());
        vm.prank(bob); v.exitEarly(1); vm.warp(block.timestamp + 7 days); vm.prank(al); v.withdraw(0);
        assertTrue(v.solvent()); assertEq(v.lockedPrincipal(), 0);
    }
}
