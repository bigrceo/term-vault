# TERM

Fixed-rate USDC deposits on Elysium (chain 99901). Deposit for 7 or 30 days; the full interest is moved out of the reserve and locked next to the deposit in the same transaction. Withdraw principal + interest at maturity. Early exit returns the principal only.

- `contracts/src/TermVault.sol` — the vault. `cd contracts && forge test` → 10 tests (quotes, locking, maturity, early exit, caps, reserve limits, owner cannot touch locked funds, fuzzed solvency).
- `public/` — site. Reads the vault live from the Elysium RPC. Brand, vault address and token CA live in `public/brand.js` only.
- Vault on Elysium: `0xa8CB27fC7cb27c571c3419cc045E42e9FaE556f5` (deployed 2026-12-08, tx 0xa874eab869ffa50ca5cb5788afb347861bbc5007adba9688d779cabb474371a3).
- Fund the reserve: `approve` USDC then `fund(amount)`. 1,000 USDC of reserve covers about 101,000 USDC of 30-day deposits at 12%.
- Token CA: `scripts/set-ca.sh 0x…`.

The owner can fund the reserve, set rates and caps for future deposits, and take back reserve no deposit has locked. No function moves principal or locked interest anywhere but back to the depositor.
