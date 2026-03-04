import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { ethers } from "ethers";
import {
  getProvider,
  CONTRACTS,
  DEPLOY_BLOCKS,
  PAXOS_FREEZE_ABI,
} from "../lib/ethers.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "../../data");
const CHUNK = 5000;
const DELAY_MS = 400;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function syncPyusd() {
  const provider = getProvider();
  const contract = new ethers.Contract(
    CONTRACTS.PYUSD,
    PAXOS_FREEZE_ABI,
    provider,
  );
  const toBlock = Number(await provider.getBlockNumber());
  const set = new Set();
  const deployBlock = DEPLOY_BLOCKS.PYUSD;

  for (let from = deployBlock; from <= toBlock; from += CHUNK) {
    const to = Math.min(from + CHUNK - 1, toBlock);
    const addLogs = await contract.queryFilter(
      contract.filters.FreezeAddress(),
      from,
      to,
    );
    await sleep(DELAY_MS);
    const removeLogs = await contract.queryFilter(
      contract.filters.UnfreezeAddress(),
      from,
      to,
    );
    await sleep(DELAY_MS);
    for (const log of addLogs) {
      const addr = log.args && (log.args.addr ?? log.args[0]);
      if (addr) set.add(String(addr).toLowerCase());
    }
    for (const log of removeLogs) {
      const addr = log.args && (log.args.addr ?? log.args[0]);
      if (addr) set.delete(String(addr).toLowerCase());
    }
  }

  const addresses = [...set].sort().map((a) => ethers.getAddress(a));
  const updatedAt = new Date().toISOString();
  const out = { addresses, updatedAt, lastBlock: toBlock };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    join(DATA_DIR, "pyusd-blacklist.json"),
    JSON.stringify(out, null, 2),
  );
  return { count: addresses.length, updatedAt, lastBlock: toBlock };
}
