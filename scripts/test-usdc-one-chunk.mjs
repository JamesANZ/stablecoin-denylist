/**
 * One-chunk test using same code path as sync: getProvider(), CONTRACTS, hex blocks.
 * Chunk 10270000–10274999 contains the first USDC Blacklisted event (block 10274701).
 */
import "dotenv/config";
import { getProvider, CONTRACTS, DEPLOY_BLOCKS } from "../src/lib/ethers.js";
import { ethers } from "ethers";

const BLACKLISTED_TOPIC = ethers.id("Blacklisted(address)");
const from = 10270000;
const to = 10274999;
const fromBlockHex = "0x" + from.toString(16);
const toBlockHex = "0x" + to.toString(16);

const provider = getProvider();
const addLogs = await provider.getLogs({
  address: CONTRACTS.USDC,
  topics: [BLACKLISTED_TOPIC],
  fromBlock: fromBlockHex,
  toBlock: toBlockHex,
});

console.log("Chunk", from, "-", to, "| addLogs:", addLogs.length);
if (addLogs.length > 0) {
  console.log("First log blockNumber:", addLogs[0].blockNumber);
}
