import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { syncOfac } from "../src/sync/ofac.js";
import { syncUsdc } from "../src/sync/usdc.js";
import { syncUsdt } from "../src/sync/usdt.js";
import { syncPyusd } from "../src/sync/pyusd.js";
import { syncUsds } from "../src/sync/usds.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = join(__dirname, "..");
const DATA_DIR = join(ROOT_DIR, "data");

dotenv.config({ path: join(__dirname, "..", ".env") });

function loadAddresses(filename) {
  const data = loadJson(filename);
  return data && Array.isArray(data.addresses) ? data.addresses : [];
}

function loadJson(filename) {
  const path = join(DATA_DIR, filename);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

async function main() {
  const run = async (name, fn) => {
    try {
      const result = await fn();
      console.log(
        `${name} done${result?.count != null ? ` (${result.count} addresses)` : ""}.`,
      );
    } catch (e) {
      console.error(`${name} failed:`, e.message);
    }
  };

  console.log("Syncing OFAC...");
  await run("OFAC", syncOfac);
  console.log("Syncing USDC...");
  await run("USDC", syncUsdc);
  console.log("Syncing USDT...");
  await run("USDT", syncUsdt);
  console.log("Syncing PYUSD...");
  await run("PYUSD", syncPyusd);
  console.log("Syncing USDS (USDP)...");
  await run("USDS", syncUsds);

  console.log("Merging lists...");
  const ofac = loadAddresses("ofac-addresses.json");
  const usdc = loadAddresses("usdc-blacklist.json");
  const usdt = loadAddresses("usdt-blacklist.json");
  const pyusd = loadAddresses("pyusd-blacklist.json");
  const usds = loadAddresses("usds-blacklist.json");

  const seen = new Set();
  const addresses = [];
  for (const list of [ofac, usdc, usdt, pyusd, usds]) {
    for (const a of list) {
      const key = a.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        addresses.push(a);
      }
    }
  }
  addresses.sort();

  const updatedAt = new Date().toISOString();
  const denylist = { addresses, updatedAt };
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    join(DATA_DIR, "denylist.json"),
    JSON.stringify(denylist, null, 2),
  );
  console.log("Wrote denylist.json:", addresses.length, "unique addresses");

  // Inline denylist (and all list data) into the static page so it works without a server
  const staticData = {
    ofac: loadJson("ofac-addresses.json"),
    usdc: loadJson("usdc-blacklist.json"),
    usdt: loadJson("usdt-blacklist.json"),
    pyusd: loadJson("pyusd-blacklist.json"),
    usds: loadJson("usds-blacklist.json"),
    denylist,
  };
  const templatePath = join(ROOT_DIR, "index.template.html");
  const htmlPath = join(ROOT_DIR, "index.html");
  const template = readFileSync(templatePath, "utf8");
  const inlineScript =
    "<script>window.DENYLIST_DATA=" +
    JSON.stringify(staticData) +
    ";<\/script>";
  const html = template.replace("<!-- DENYLIST_DATA_PLACEHOLDER -->", inlineScript);
  writeFileSync(htmlPath, html);
  console.log("Wrote index.html (static page with inlined denylist)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
