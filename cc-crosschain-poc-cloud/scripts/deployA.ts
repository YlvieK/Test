
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying to Chain A with:", deployer.address);

  // A simple test token to lock (could reuse BridgeToken for demo)
  const ERC20 = await ethers.getContractFactory("BridgeToken");
  const mpcAddr = ethers.ZeroAddress; // placeholder, will set after
  const tokenA = await ERC20.deploy("DemoA", "DA", mpcAddr);
  await tokenA.waitForDeployment();
  console.log("TokenA:", await tokenA.getAddress());

  // Verifier line A (MPC)
  const Mpc = await ethers.getContractFactory("MpcVerifier");
  const mpc = await Mpc.deploy(deployer.address); // trusted signer = deployer for demo
  await mpc.waitForDeployment();
  console.log("MpcVerifierA:", await mpc.getAddress());

  // Verifier line B (Optimistic)
  const Inbox = await ethers.getContractFactory("OptimisticInbox");
  const inbox = await Inbox.deploy(60); // 60s window for demo
  await inbox.waitForDeployment();
  console.log("OptimisticInboxA:", await inbox.getAddress());

  const Lock = await ethers.getContractFactory("Lockbox");
  const lock = await Lock.deploy(await tokenA.getAddress(), await mpc.getAddress());
  await lock.waitForDeployment();
  console.log("LockboxA:", await lock.getAddress());

  // Give the deployer some tokens on A to lock
  const mintTx = await tokenA.mintWithAuth(deployer.address, ethers.parseEther("1000"), ethers.id("BOOT_A"));
  console.log("Mint bootstrap tx:", mintTx.hash);
}

main().catch((e) => { console.error(e); process.exit(1); });
