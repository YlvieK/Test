
# Cross-Chain Bridge PoC (Two Lines: MPC-fast & Optimistic-strong)

This is a minimal, **teachable** PoC for cross-chain token transfer & message authorization.
- **Line A (Fast)**: Off-chain threshold/MPC aggregated signature (simulated by a single signer) → on-chain `MpcVerifier` authorizes messages.
- **Line B (Strong)**: Optimistic inbox with challenge window → anyone can post a message; if unchallenged after `CHALLENGE_WINDOW`, it becomes authorized.

> Goal: Show end-to-end **lock→mint** and **burn→unlock** across Chain A and Chain B with two verification lines, plus a small TypeScript relayer.

## Repo Structure
- `contracts/common/MpcVerifier.sol` — accepts an ECDSA signature from a trusted aggregator (simulating MPC/TSS).  
- `contracts/common/OptimisticInbox.sol` — optimistic message posting & challenge/authorization.  
- `contracts/bridge/BridgeToken.sol` — ERC20-like token on Chain B: `mint` requires authorization, `burn` emits message for unlock on Chain A.  
- `contracts/bridge/Lockbox.sol` — vault on Chain A: `lock` emits message for mint on Chain B; `unlock` requires authorization.
- `scripts/` — deployment & simple demo scripts.
- `relayer/` — a tiny TS service listening to events and forwarding as messages (line A & B).

## Install & Build
```bash
npm i
npx hardhat compile
```

## Local Demo (Hardhat in-process two chains)
For a quick smoke test using two in-process nodes (Chain A & Chain B), run:
```bash
# terminal 1
npx hardhat node --port 8545
# terminal 2
npx hardhat node --port 9545
```
Copy the first account's private keys from each node to `.env` and then:
```bash
# Deploy to Chain A (localhost:8545)
npx hardhat run scripts/deployA.ts --network localA
# Deploy to Chain B (localhost:9545)
npx hardhat run scripts/deployB.ts --network localB
```

Populate `relayer/.env` with RPC URLs & keys, then run:
```bash
cd relayer
npm i
npm run dev
```

## What to Observe
- **Lock on A → Mint on B** (both lines supported; pick one by enabling env toggles).  
- **Burn on B → Unlock on A**.  
- Challenge a message in the optimistic line and see it **fail authorization**.  
- Change `CHALLENGE_WINDOW` to simulate liveness/security tradeoff.

## Test Checklist
1. **Happy path (MPC line)**: lock(A) ↦ relayer signs ↦ authorize(B) ↦ mint(B) ↦ burn(B) ↦ authorize(A) ↦ unlock(A).
2. **Happy path (Optimistic line)**: lock(A) ↦ post(B) ↦ wait window ↦ authorize(B) ↦ mint(B). Symmetric for burn/unlock.
3. **Challenge works**: post(B) ↦ challenge within window ↦ authorization fails; funds remain safe.
4. **Replay protection**: same message ID cannot be authorized twice.
5. **Signer rotation**: update trusted signer in `MpcVerifier`; old signatures become invalid.
6. **Pause/Guard**: pause gateway (owner) halts mint/unlock; unpause resumes.
7. **Parameter sanity**: min amount, fee sanity (optional), reorg-safe waiting if you extend to real testnets.

## Networks
`hardhat.config.ts` includes `localA` & `localB` profiles. Add public testnets (Sepolia/Amoy) with your keys if needed.

---

**DISCLAIMER**: Security is intentionally simplified for pedagogy. Do *NOT* use in production.
