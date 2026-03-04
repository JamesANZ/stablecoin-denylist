import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { ethers } from "ethers";
import {
  getProvider,
  CONTRACTS,
  DEPLOY_BLOCKS,
  USDC_ABI,
} from "../lib/ethers.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "../../data");
const CHUNK = 3000;
const DELAY_MS = 600;
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 8000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function queryFilterWithRetry(contract, filter, fromBlock, toBlock) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await contract.queryFilter(filter, fromBlock, toBlock);
    } catch (e) {
      const msg = String(e?.message ?? e?.reason ?? "");
      const isRateLimit = msg.includes("Too Many Requests") || msg.includes("32005");
      if (isRateLimit && attempt < MAX_RETRIES) {
        console.warn(`USDC rate limited, waiting ${RETRY_DELAY_MS / 1000}s before retry ${attempt}/${MAX_RETRIES}`);
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      throw e;
    }
  }
}

export async function syncUsdc() {
  const provider = getProvider();
  const contract = new ethers.Contract(CONTRACTS.USDC, USDC_ABI, provider);
  const latest = Number(await provider.getBlockNumber());
  const toBlock = process.env.USDC_SYNC_MAX_BLOCK
    ? Math.min(latest, Number(process.env.USDC_SYNC_MAX_BLOCK))
    : latest;
  const set = new Set();
  const deployBlock = DEPLOY_BLOCKS.USDC;

  for (let from = deployBlock; from <= toBlock; from += CHUNK) {
    const to = Math.min(from + CHUNK - 1, toBlock);
    const addLogs = await queryFilterWithRetry(
      contract,
      contract.filters.Blacklisted(),
      from,
      to,
    );
    if (addLogs.length > 0)
      console.log(`USDC Blacklisted logs in blocks ${from}-${to}: ${addLogs.length}`);
    await sleep(DELAY_MS);
    const removeLogs = await queryFilterWithRetry(
      contract,
      contract.filters.UnBlacklisted(),
      from,
      to,
    );
    await sleep(DELAY_MS);
    for (const log of addLogs) {
      const addr = log.args && (log.args._account ?? log.args[0]);
      if (addr) set.add(String(addr).toLowerCase());
    }
    for (const log of removeLogs) {
      const addr = log.args && (log.args._account ?? log.args[0]);
      if (addr) set.delete(String(addr).toLowerCase());
    }
  }

  const addresses = [...set].sort().map((a) => ethers.getAddress(a));
  const updatedAt = new Date().toISOString();
  const out = { addresses, updatedAt, lastBlock: toBlock };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    join(DATA_DIR, "usdc-blacklist.json"),
    JSON.stringify(out, null, 2),
  );
  return { count: addresses.length, updatedAt, lastBlock: toBlock };
}
