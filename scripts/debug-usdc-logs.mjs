import "dotenv/config";
import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider(
  "https://mainnet.infura.io/v3/" + process.env.INFURA_API_KEY
);
const txHash =
  "0x15cbde1b9bf285db50e22eeff1a7d04ea267dd94726df8ecabdb4cb6c2b590cb";
const receipt = await provider.getTransactionReceipt(txHash);
console.log("Block:", receipt.blockNumber);
console.log("Logs count:", receipt.logs.length);
for (const log of receipt.logs) {
  console.log("---");
  console.log("address:", log.address);
  console.log("topic0:", log.topics[0]);
  console.log("topics:", JSON.stringify(log.topics));
  console.log("data:", log.data);
}
console.log("\nOur expected topic Blacklisted(address):", ethers.id("Blacklisted(address)"));
console.log("Our expected topic UnBlacklisted(address):", ethers.id("UnBlacklisted(address)"));

// Query getLogs for that block
const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const topic0 = ethers.id("Blacklisted(address)");
const logs = await provider.getLogs({
  address: USDC,
  topics: [topic0],
  fromBlock: 10274701,
  toBlock: 10274701,
});
console.log("\ngetLogs for block 10274701 only:", logs.length, "logs");

// Simulate sync loop: one chunk that includes 10274701 (from 10270000, CHUNK 5000 -> to 10274999)
const from = 10270000;
const to = 10274999;
const logsChunk = await provider.getLogs({
  address: USDC,
  topics: [topic0],
  fromBlock: from,
  toBlock: to,
});
console.log("getLogs for chunk", from, "-", to, ":", logsChunk.length, "logs");

// First chunk from sync (deploy block 6082465)
const deployBlock = 6082465;
const CHUNK = 5000;
const from1 = deployBlock;
const to1 = from1 + CHUNK - 1;
const logsFirstChunk = await provider.getLogs({
  address: USDC,
  topics: [topic0],
  fromBlock: from1,
  toBlock: to1,
});
console.log("\nFirst sync chunk", from1, "-", to1, ":", logsFirstChunk.length, "logs");
