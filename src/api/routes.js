import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "../../data");

function readJson(filename) {
  const path = join(DATA_DIR, filename);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

export function registerRoutes(app) {
  const sources = [
    { key: "ofac", file: "ofac-addresses.json" },
    { key: "usdc", file: "usdc-blacklist.json" },
    { key: "usdt", file: "usdt-blacklist.json" },
    { key: "pyusd", file: "pyusd-blacklist.json" },
    { key: "usds", file: "usds-blacklist.json" },
  ];

  for (const { key, file } of sources) {
    app.get(`/api/${key}`, (req, res) => {
      const data = readJson(file);
      if (!data)
        return res
          .status(404)
          .json({ error: "Not found", message: "Run npm run sync first." });
      res.json(data);
    });
  }

  app.get("/api/denylist", (req, res) => {
    const data = readJson("denylist.json");
    if (!data)
      return res
        .status(404)
        .json({ error: "Not found", message: "Run npm run sync first." });
    res.json(data);
  });
}
