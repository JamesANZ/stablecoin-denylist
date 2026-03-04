import { ethers } from "ethers";

const INFURA_URL = "https://mainnet.infura.io/v3";

export function getRpcUrl() {
  const key = process.env.INFURA_API_KEY;
  if (!key)
    throw new Error(
      "INFURA_API_KEY is required. Set it in .env (see .env.example).",
    );
  return `${INFURA_URL}/${key}`;
}

export function getProvider() {
  return new ethers.JsonRpcProvider(getRpcUrl());
}

/** Normalize to checksummed address; skip invalid (e.g. BTC). */
export function normalizeAddress(addr) {
  if (!addr || typeof addr !== "string") return null;
  const s = addr.trim();
  if (!s.startsWith("0x") || s.length !== 42) return null;
  try {
    return ethers.getAddress(s);
  } catch {
    return null;
  }
}

// Contract addresses (Ethereum mainnet)
export const CONTRACTS = {
  USDC: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  PYUSD: "0x6c3ea9036406852006290770BEdFcAbA0e23A0e8",
  USDP: "0x8E870D67F660D95d5be530380D0eC0bd388289E1",
};

// Contract creation blocks (Ethereum mainnet). Hardcoded; sync starts event log lookup here.
export const DEPLOY_BLOCKS = {
  USDC: 6082465,
  USDT: 4634748,
  PYUSD: 15921958,
  USDP: 6294931,
};

// Minimal ABIs for event querying only
export const USDC_ABI = [
  "event Blacklisted(address indexed _account)",
  "event UnBlacklisted(address indexed _account)",
];

export const USDT_ABI = [
  "event AddedBlackList(address _account)",
  "event RemovedBlackList(address _account)",
];

export const PAXOS_FREEZE_ABI = [
  "event FreezeAddress(address indexed addr)",
  "event UnfreezeAddress(address indexed addr)",
];
