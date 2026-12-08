// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title TermVault — fixed-rate USDC term deposits on Elysium.
/// A deposit picks a term (7 or 30 days). The full interest for that term is moved out of the
/// interest reserve and locked next to the principal in the same transaction, so a deposit can
/// only open if its interest already sits in the contract. Principal never leaves the contract.
/// At maturity the depositor withdraws principal + interest. Leaving early returns the principal
/// only; the locked interest goes back to the reserve.
/// The owner can fund the reserve, change the rates for future deposits and take back reserve
/// that is not locked. The owner can never touch principal or interest locked for a deposit.
contract TermVault is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdc;

    struct Term { uint32 duration; uint32 aprBps; uint128 cap; uint128 open; } // cap/open = principal, 6dp
    Term[] public terms;

    struct Position { address owner; uint128 principal; uint128 interest; uint64 start; uint64 maturity; uint8 termId; bool closed; }
    Position[] public positions;
    mapping(address => uint256[]) private _ids;

    uint256 public reserve;         // USDC available to pay interest on new deposits
    uint256 public lockedPrincipal; // USDC owed back as principal
    uint256 public lockedInterest;  // USDC already set aside as interest
    uint256 public paidInterest;    // lifetime interest paid out

    event Funded(address indexed from, uint256 amount);
    event Opened(uint256 indexed id, address indexed owner, uint8 termId, uint256 principal, uint256 interest, uint256 maturity);
    event Withdrawn(uint256 indexed id, address indexed owner, uint256 principal, uint256 interest);
    event Exited(uint256 indexed id, address indexed owner, uint256 principal, uint256 interestReturned);
    event TermSet(uint8 indexed termId, uint32 duration, uint32 aprBps, uint128 cap);
    event ReserveSwept(uint256 amount);

    error Zero(); error BadTerm(); error CapReached(); error ReserveTooLow(); error NotOwner(); error Closed(); error NotMature(); error AprTooHigh();

    uint32 public constant MAX_APR_BPS = 5000; // 50%

    constructor(IERC20 _usdc) Ownable(msg.sender) {
        usdc = _usdc;
        terms.push(Term(7 days, 800, 250_000e6, 0));
        terms.push(Term(30 days, 1200, 250_000e6, 0));
    }

    // ---------- views ----------
    function termCount() external view returns (uint256) { return terms.length; }
    function positionCount() external view returns (uint256) { return positions.length; }
    function idsOf(address user) external view returns (uint256[] memory) { return _ids[user]; }
    function quote(uint8 termId, uint256 amount) public view returns (uint256 interest) {
        Term memory t = terms[termId];
        interest = amount * t.aprBps * t.duration / (10_000 * 365 days);
    }
    /// Largest deposit the reserve can pay interest on right now, capped by the term's room.
    function capacity(uint8 termId) external view returns (uint256) {
        Term memory t = terms[termId];
        uint256 room = t.cap > t.open ? t.cap - t.open : 0;
        if (t.aprBps == 0) return room;
        uint256 byReserve = reserve * 10_000 * 365 days / (uint256(t.aprBps) * t.duration);
        return byReserve < room ? byReserve : room;
    }
    /// True when the contract holds every dollar it owes plus the free reserve.
    function solvent() external view returns (bool) {
        return usdc.balanceOf(address(this)) >= lockedPrincipal + lockedInterest + reserve;
    }

    // ---------- users ----------
    function deposit(uint8 termId, uint256 amount) external nonReentrant returns (uint256 id) {
        if (amount == 0) revert Zero();
        if (termId >= terms.length) revert BadTerm();
        Term storage t = terms[termId];
        if (uint256(t.open) + amount > t.cap) revert CapReached();
        uint256 interest = quote(termId, amount);
        if (interest > reserve) revert ReserveTooLow();
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        reserve -= interest; lockedInterest += interest; lockedPrincipal += amount; t.open += uint128(amount);
        id = positions.length;
        uint64 maturity = uint64(block.timestamp + t.duration);
        positions.push(Position(msg.sender, uint128(amount), uint128(interest), uint64(block.timestamp), maturity, termId, false));
        _ids[msg.sender].push(id);
        emit Opened(id, msg.sender, termId, amount, interest, maturity);
    }

    function withdraw(uint256 id) external nonReentrant {
        Position storage p = positions[id];
        if (p.owner != msg.sender) revert NotOwner();
        if (p.closed) revert Closed();
        if (block.timestamp < p.maturity) revert NotMature();
        p.closed = true;
        lockedPrincipal -= p.principal; lockedInterest -= p.interest; paidInterest += p.interest; terms[p.termId].open -= p.principal;
        usdc.safeTransfer(msg.sender, uint256(p.principal) + p.interest);
        emit Withdrawn(id, msg.sender, p.principal, p.interest);
    }

    /// Leave before maturity: principal back in full, interest forfeited to the reserve.
    function exitEarly(uint256 id) external nonReentrant {
        Position storage p = positions[id];
        if (p.owner != msg.sender) revert NotOwner();
        if (p.closed) revert Closed();
        p.closed = true;
        lockedPrincipal -= p.principal; lockedInterest -= p.interest; reserve += p.interest; terms[p.termId].open -= p.principal;
        usdc.safeTransfer(msg.sender, p.principal);
        emit Exited(id, msg.sender, p.principal, p.interest);
    }

    // ---------- reserve ----------
    /// Anyone can add to the interest reserve.
    function fund(uint256 amount) external nonReentrant {
        if (amount == 0) revert Zero();
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        reserve += amount;
        emit Funded(msg.sender, amount);
    }
    /// Owner takes back reserve that no deposit has locked.
    function sweepReserve(uint256 amount) external onlyOwner {
        reserve -= amount;
        usdc.safeTransfer(msg.sender, amount);
        emit ReserveSwept(amount);
    }
    /// Rates and caps for future deposits only. Open positions keep their locked interest.
    function setTerm(uint8 termId, uint32 aprBps, uint128 cap) external onlyOwner {
        if (termId >= terms.length) revert BadTerm();
        if (aprBps > MAX_APR_BPS) revert AprTooHigh();
        terms[termId].aprBps = aprBps; terms[termId].cap = cap;
        emit TermSet(termId, terms[termId].duration, aprBps, cap);
    }
}
