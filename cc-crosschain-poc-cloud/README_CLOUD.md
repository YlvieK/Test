
# Cloud Quickstart (No Local Install)

You can run everything inside **GitHub Codespaces** or **Gitpod**.

## Option A: GitHub Codespaces (recommended)
1. Create a new GitHub repo and upload this folder (or push via `git init`).
2. Click **Code → Create codespace on main**. The devcontainer will preinstall Node & deps.
3. In the Codespaces terminal:
   - Open **Terminal → New Terminal** (you'll use two terminals).
   - **Terminal #1 (Chain A):**
     ```bash
     npx hardhat node --port 8545
     ```
   - **Terminal #2 (Chain B):**
     ```bash
     npx hardhat node --port 9545
     ```
4. Create `.env` at project root using the two private keys printed by each node:
   ```bash
   echo "PRIVATE_KEY_A=<paste key from 8545>" > .env
   echo "PRIVATE_KEY_B=<paste key from 9545>" >> .env
   ```
5. Deploy:
   ```bash
   npx hardhat run scripts/deployA.ts --network localA
   npx hardhat run scripts/deployB.ts --network localB
   ```
   Copy the printed addresses.
6. Configure the relayer:
   ```bash
   cd relayer
   cp .env.example .env
   # edit .env: set RPC_A/B, PK_RELAYER(=PRIVATE_KEY_B), and the contract addresses from step 5
   npm run dev
   ```
7. Trigger a lock on Chain A using the Hardhat console (see main README step 6). Watch the relayer mint on Chain B.

## Option B: Gitpod
1. Push the project to GitHub and open it in **gitpod.io**.
2. After workspace starts, open two terminals and run:
   ```bash
   npx hardhat node --port 8545
   npx hardhat node --port 9545
   ```
3. Follow steps 4–7 from Option A.

## Option C: Public Testnets (no local nodes)
Instead of local nodes, target public testnets such as **Sepolia** (Ethereum) and **Amoy** (Polygon).

1. Get RPC URLs from Alchemy/Infura/etc. and a funded test key on both networks.
2. Extend `hardhat.config.ts`:
   ```ts
   sepolia: {
     url: process.env.RPC_SEPOLIA!,
     accounts: [process.env.PRIVATE_KEY_A!]
   },
   amoy: {
     url: process.env.RPC_AMOY!,
     accounts: [process.env.PRIVATE_KEY_B!]
   }
   ```
3. Set env vars in Codespaces/Gitpod:
   ```bash
   export RPC_SEPOLIA=...
   export RPC_AMOY=...
   export PRIVATE_KEY_A=0x...
   export PRIVATE_KEY_B=0x...
   ```
4. Deploy to public testnets:
   ```bash
   npx hardhat run scripts/deployA.ts --network sepolia
   npx hardhat run scripts/deployB.ts --network amoy
   ```
5. Edit `relayer/.env` to use those RPC URLs and start `npm run dev`.

### Notes
- Public testnets **cost gas** (test ETH/MATIC). Faucet before testing.
- Codespaces/Gitpod expose ports 8545/9545; you can ignore them if using public testnets.
