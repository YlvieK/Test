
import 'dotenv/config';
import { ethers } from "ethers";

// Message encoding: keccak256(chainId_src, chainId_dst, contract, action, to, amount, nonce)
function buildMsgId(
  srcChainId: bigint, dstChainId: bigint,
  contract: string, action: string, to: string, amount: bigint, nonce: bigint
): string {
  const enc = ethers.AbiCoder.defaultAbiCoder().encode(
    ["uint256","uint256","address","string","address","uint256","uint256"],
    [srcChainId, dstChainId, contract, action, to, amount, nonce]
  );
  return ethers.keccak256(enc);
}

async function main() {
  const rpcA = process.env.RPC_A!;
  const rpcB = process.env.RPC_B!;
  const pk   = process.env.PK_RELAYER!;

  const providerA = new ethers.JsonRpcProvider(rpcA);
  const providerB = new ethers.JsonRpcProvider(rpcB);
  const wA = new ethers.Wallet(pk, providerA);
  const wB = new ethers.Wallet(pk, providerB);

  // Load deployed addresses (fill in .env)
  const LOCKBOX_A = process.env.LOCKBOX_A!;
  const TOKEN_A   = process.env.TOKEN_A!;
  const MPC_A     = process.env.MPC_A!;
  const INBOX_A   = process.env.INBOX_A!;

  const TOKEN_B   = process.env.TOKEN_B!;
  const MPC_B     = process.env.MPC_B!;
  const INBOX_B   = process.env.INBOX_B!;

  // ABIs (minimal)
  const erc20 = [
    "event Burned(address indexed from, uint256 amount, bytes32 messageId)",
    "event Minted(address indexed to, uint256 amount, bytes32 messageId)",
    "function mintWithAuth(address to, uint256 amount, bytes32 messageId) external"
  ];
  const lockbox = [
    "event Locked(address indexed from, address indexed recipientOnB, uint256 amount, bytes32 messageId)",
    "event Unlocked(address indexed to, uint256 amount, bytes32 messageId)",
    "function unlock(address to, uint256 amount, bytes32 messageId) external"
  ];
  const mpc = [
    "function authorize(bytes32 messageId, bytes signature) external"
  ];
  const inbox = [
    "function post(bytes32 messageId) external",
    "function finalize(bytes32 messageId) external"
  ];

  const lockA = new ethers.Contract(LOCKBOX_A, lockbox, wA);
  const tokB  = new ethers.Contract(TOKEN_B, erc20, wB);
  const mpcB  = new ethers.Contract(MPC_B, mpc, wB);
  const inbB  = new ethers.Contract(INBOX_B, inbox, wB);

  // Line A: MPC-fast (sign & authorize on B)
  lockA.on("Locked", async (_from: string, recipientOnB: string, amount: bigint, messageId: string, ev:any) => {
    console.log("[LockA] ->", {recipientOnB, amount: amount.toString(), messageId});
    // MPC line: relayer signs messageId
    const ethHash = ethers.hashMessage(ethers.getBytes(messageId));
    const sig = await wB.signMessage(ethers.getBytes(messageId));
    const tx = await mpcB.authorize(messageId, sig);
    await tx.wait();
    console.log("[Relayer/MPC] authorized on B:", tx.hash);

    // Mint
    const tx2 = await tokB.mintWithAuth(recipientOnB, amount, messageId);
    await tx2.wait();
    console.log("[Mint/B] ok:", tx2.hash);
  });

  // Line B: Optimistic-strong (post then finalize)
  lockA.on("Locked", async (_from: string, recipientOnB: string, amount: bigint, messageId: string) => {
    console.log("[LockA] OPT posting msg to B:", messageId);
    const tx = await inbB.post(messageId);
    await tx.wait();
    console.log("[InboxB] posted:", tx.hash);
    // NOTE: In real-world, you'd wait CHALLENGE_WINDOW then call finalize
    // setTimeout or a cron to call finalize(messageId) later.
  });

  console.log("Relayer started. Listening for events...");
}

main().catch((e)=>{ console.error(e); process.exit(1); });
