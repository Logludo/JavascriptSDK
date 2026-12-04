import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const checkOnly = process.argv.includes("--check");

const require = createRequire(import.meta.url);

function resolveTool(pkgName, binRelPath) {
  const localPkg = path.join(rootDir, "node_modules", pkgName);
  if (fs.existsSync(localPkg)) return localPkg;
  const siblingPkg = path.resolve(rootDir, "../../dashboard/node_modules", pkgName);
  if (fs.existsSync(siblingPkg)) return siblingPkg;
  const localBin = path.join(rootDir, "node_modules", ".bin", binRelPath);
  if (fs.existsSync(localBin)) return localBin;
  return null;
}

const tsDir = resolveTool("typescript", "tsc");
const esbuildDir = resolveTool("esbuild", "esbuild");

if (!tsDir) {
  console.error("Could not find TypeScript compiler. Run `npm install` or ensure dashboard/node_modules exists.");
  process.exit(1);
}

const tscBin = path.join(tsDir, "bin", "tsc");

// 1. Typecheck & emit .d.ts declarations
execFileSync(
  process.execPath,
  [
    tscBin,
    "-p",
    path.join(rootDir, "tsconfig.json"),
    ...(checkOnly ? ["--noEmit"] : ["--emitDeclarationOnly", "--outDir", distDir]),
  ],
  { stdio: "inherit", cwd: rootDir }
);

if (checkOnly) {
  console.log("✅ Typecheck passed.");
  process.exit(0);
}

if (!esbuildDir) {
  console.error("Could not find esbuild. Run `npm install` or ensure dashboard/node_modules exists.");
  process.exit(1);
}

const esbuild = require(esbuildDir);

fs.mkdirSync(distDir, { recursive: true });

const banner = `/* @logludo/sdk v1.0.0 | Zero-Dependency JavaScript Game Analytics SDK | https://logludo.com */`;

await Promise.all([
  // 2. ESM entry for npm/bundlers
  esbuild.build({
    entryPoints: [path.join(rootDir, "src/index.ts")],
    outfile: path.join(distDir, "index.mjs"),
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: ["es2020"],
    banner: { js: banner },
    sourcemap: false,
    minify: false,
  }),
  // 3. CommonJS entry for Node/legacy bundlers
  esbuild.build({
    entryPoints: [path.join(rootDir, "src/index.ts")],
    outfile: path.join(distDir, "index.cjs"),
    bundle: true,
    format: "cjs",
    platform: "neutral",
    target: ["es2020"],
    banner: { js: banner },
    sourcemap: false,
    minify: false,
  }),
  // 4. Standalone single-file readable ESM drop-in (used by Autolytics & direct imports)
  esbuild.build({
    entryPoints: [path.join(rootDir, "src/index.ts")],
    outfile: path.join(distDir, "logludo.esm.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["es2020"],
    banner: { js: banner },
    sourcemap: false,
    minify: false,
  }),
  // 5. Classic browser <script> / CDN IIFE bundle exposing window.LOGLUDO
  esbuild.build({
    entryPoints: [path.join(rootDir, "src/global.ts")],
    outfile: path.join(distDir, "logludo.iife.js"),
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["es2019"],
    banner: { js: banner },
    sourcemap: false,
    minify: true,
  }),
]);

// Remove global.d.ts if emitted so index.d.ts stays clean
const globalDts = path.join(distDir, "global.d.ts");
if (fs.existsSync(globalDts)) {
  fs.unlinkSync(globalDts);
}

// Create a standalone single-file logludo.d.ts for drop-in TypeScript projects
const dtsParts = ["types.d.ts", "path.d.ts", "storage.d.ts", "environment.d.ts", "capture.d.ts", "client.d.ts", "index.d.ts"];
const mergedDts = dtsParts
  .map((file) => {
    const full = path.join(distDir, file);
    if (!fs.existsSync(full)) return "";
    return fs
      .readFileSync(full, "utf8")
      .split(/\r?\n/)
      .filter((line) => !/^\s*import\s+.*from\s+["']\.\//.test(line) && !/^\s*export\s+\*\s+from\s+["']\.\//.test(line))
      .join("\n")
      .replace(/^\s*export\s+\{\s*[\s\S]*?\}\s+from\s+["']\.\/[^"']+["'];?\s*$/gm, "")
      .replace(/^\s*export\s+type\s+\{\s*[\s\S]*?\}\s+from\s+["']\.\/[^"']+["'];?\s*$/gm, "");
  })
  .join("\n");
fs.writeFileSync(path.join(distDir, "logludo.d.ts"), mergedDts.trim() + "\n");

console.log("✅ Built @logludo/sdk into dist/ (ESM, CJS, IIFE, .d.ts).");
