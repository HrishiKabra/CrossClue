import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, "..");
const extensionSourceDir = path.join(frontendRoot, "extension");
const extensionDistDir = path.join(frontendRoot, "dist", "extension");
const panelDistDir = path.join(frontendRoot, "dist", "panel");

async function copyDirectory(source, target) {
  await fs.mkdir(target, { recursive: true });
  const entries = await fs.readdir(source, { withFileTypes: true });
  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      await copyDirectory(sourcePath, targetPath);
      continue;
    }
    await fs.copyFile(sourcePath, targetPath);
  }
}

async function main() {
  await fs.rm(extensionDistDir, { recursive: true, force: true });
  await fs.mkdir(extensionDistDir, { recursive: true });

  const manifestSource = path.join(extensionSourceDir, "manifest.json");
  const manifestTarget = path.join(extensionDistDir, "manifest.json");
  await fs.copyFile(manifestSource, manifestTarget);

  await copyDirectory(panelDistDir, path.join(extensionDistDir, "panel"));

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "background.ts")],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "background.js"),
  });

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "content.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "content.js"),
  });

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "extractor.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "extractor.js"),
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
