import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { normalizeAddress } from "../lib/ethers.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "../../data");
const BASE =
  "https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists";

const LISTS = [
  { url: `${BASE}/sanctioned_addresses_ETH.json`, key: "ETH" },
  { url: `${BASE}/sanctioned_addresses_USDC.json`, key: "USDC" },
  { url: `${BASE}/sanctioned_addresses_USDT.json`, key: "USDT" },
];

export async function syncOfac() {
  const seen = new Set();
  const addresses = [];

  for (const { url, key } of LISTS) {
    let list;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`OFAC: ${key} list HTTP ${res.status} ${res.statusText} — ${url}`);
        continue;
      }
      const raw = await res.json();
      list = Array.isArray(raw) ? raw : raw.addresses || [];
    } catch (e) {
      console.warn(`OFAC: fetch ${key} failed`, e.message);
      continue;
    }
    let added = 0;
    for (const a of list) {
      const addr = normalizeAddress(
        typeof a === "string" ? a : a?.address ?? a,
      );
      if (addr && !seen.has(addr.toLowerCase())) {
        seen.add(addr.toLowerCase());
        addresses.push(addr);
        added++;
      }
    }
    console.log(`OFAC ${key}: ${added} new (${list.length} raw, ${addresses.length} total so far)`);
  }

  const updatedAt = new Date().toISOString();
  const out = { addresses: addresses.sort(), updatedAt };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    join(DATA_DIR, "ofac-addresses.json"),
    JSON.stringify(out, null, 2),
  );
  return { count: addresses.length, updatedAt };
}
