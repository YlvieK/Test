
import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying to Chain B with:", deployer.address);

  const Mpc = await ethers.getContractFactory("MpcVerifier");
  const mpc = await Mpc.deploy(deployer.address);
  await mpc.waitForDeployment();
  console.log("MpcVerifierB:", await mpc.getAddress());

  const Inbox = await ethers.getContractFactory("OptimisticInbox");
  const inbox = await Inbox.deploy(60);
  await inbox.waitForDeployment();
  console.log("OptimisticInboxB:", await inbox.getAddress());

  const TokenB = await ethers.getContractFactory("BridgeToken");
  const tokenB = await TokenB.deploy("DemoB", "DB", await mpc.getAddress());
  await tokenB.waitForDeployment();
  console.log("BridgeTokenB:", await tokenB.getAddress());
}

main().catch((e) => { console.error(e); process.exit(1); });
