# TERM

Fixed-rate USDC deposits on Elysium (chain 99901). Deposit for 7 or 30 days; the full interest is moved out of the reserve and locked next to the deposit in the same transaction. Withdraw principal + interest at maturity. Early exit returns the principal only.

- `contracts/src/TermVault.sol` — the vault. `cd contracts && forge test` → 10 tests (quotes, locking, maturity, early exit, caps, reserve limits, owner cannot touch locked funds, fuzzed solvency).
- `public/` — site. Reads the vault live from the Elysium RPC. Brand, vault address and token CA live in `public/brand.js` only.
- Deploy the vault: `cd contracts && forge script script/Deploy.s.sol --rpc-url elysium --broadcast --private-key $KEY`, then `scripts/set-vault.sh 0x…`.
- Fund the reserve: `approve` USDC then `fund(amount)`. 1,000 USDC of reserve covers about 101,000 USDC of 30-day deposits at 12%.
- Token CA: `scripts/set-ca.sh 0x…`.

The owner can fund the reserve, set rates and caps for future deposits, and take back reserve no deposit has locked. No function moves principal or locked interest anywhere but back to the depositor.
