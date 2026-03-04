import "dotenv/config";
import express from "express";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { registerRoutes } from "./api/routes.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

const app = express();
app.use(express.json());

registerRoutes(app);
app.use(express.static(rootDir));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Stablecoin denylist server at http://localhost:${PORT}`);
});
