#!/usr/bin/env node
// Buat .env per klien dari env.example + nilai bersama di master env.
// Tidak pernah mencetak nilai secret; hanya path hasil dan nama variable yang kosong.
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = path.join(skillDir, "env.example");
const masterPath = process.env.HOPER_MASTER_ENV || path.join(os.homedir(), ".config", "hoper", "generate-new.env");

function usage(exitCode = 0) {
  console.log(`Pakai: node scripts/new-env.mjs <slug> [dest-dir] [--domain domain]
  <slug>       huruf kecil/angka/tanda hubung; nama DB/addon/tenant
  [dest-dir]   default: ~/Documents/imports/<slug>
  --domain     default: <slug>.vastro.id
  -h, --help   tampilkan bantuan ini
Membuat .env chmod 600 dari env.example + shared keys di ${masterPath}.
JANGAN menyalin .env production klien lama; selalu buat dari template + master draft.`);
  process.exit(exitCode);
}

const args = process.argv.slice(2);
if (args.includes("-h") || args.includes("--help")) usage(0);
let slug = "";
let destArg = "";
let domain = "";
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--domain") {
    domain = args[++i] ?? "";
  } else if (!arg.startsWith("--") && !slug) {
    slug = arg;
  } else if (!arg.startsWith("--") && !destArg) {
    destArg = arg;
  } else {
    console.error(`Argumen tidak dikenal: ${arg}`);
    usage(2);
  }
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error("Slug harus huruf kecil/angka/tanda hubung, diawali huruf/angka.");
  usage(2);
}
domain = domain || `${slug}.vastro.id`;
if (!/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(domain)) {
  console.error("Domain tidak valid.");
  process.exit(2);
}

const destDir = destArg ? path.resolve(destArg) : path.join(os.homedir(), "Documents", "imports", slug);
const target = path.join(destDir, ".env");
if (destDir === skillDir || destDir.startsWith(`${skillDir}${path.sep}`)) {
  console.error("Refusing: tujuan berada di dalam folder skill; .env harus di luar skill/repo.");
  process.exit(1);
}
if (existsSync(target)) {
  console.error(`Refusing to overwrite existing ${target}`);
  process.exit(1);
}
// Tolak menulis .env ke dalam worktree git mana pun.
for (let dir = destDir; ; dir = path.dirname(dir)) {
  if (existsSync(path.join(dir, ".git"))) {
    console.error(`Refusing: ${destDir} berada di dalam git repository (${dir}). .env tidak boleh masuk repo.`);
    process.exit(1);
  }
  const parent = path.dirname(dir);
  if (parent === dir) break;
}

/** Baca KEY=VALUE sederhana dari file tanpa menjalankan shell. */
function readEnvFile(file) {
  const values = {};
  if (!existsSync(file)) return values;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') value = value.replace(/\\(["\\$`])/g, "$1");
    }
    values[match[1]] = value;
  }
  return values;
}

/** Kutip aman untuk dibaca shell (`set -a; . ./.env`). */
function shellQuote(value) {
  const safe = String(value).replace(/\r?\n/g, " ");
  return `"${safe.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\$/g, "\\$").replace(/`/g, "\\`")}"`;
}

const REQUIRED_SHARED = [
  "HOPER_GEN_SSH",
  "HOPER_GEN_ODOO_CONTAINER",
  "HOPER_GEN_ODOO_DB_CONTAINER",
  "HOPER_GEN_PG_USER",
  "HOPER_GEN_ODOO_ADDONS_DIR",
  "HOPER_GEN_ODOO_DATA_DIR",
  "HOPER_GEN_ODOO_CONF",
  "DOKU_ENV",
  "DOKU_BASE_URL",
  "DOKU_CLIENT_ID",
  "DOKU_SECRET_KEY",
  "RAJAONGKIR_API_KEY",
];

if (!existsSync(masterPath)) {
  console.error(`Master env tidak ditemukan: ${masterPath}. Buat dulu (chmod 600) atau isi .env manual dari env.example.`);
  process.exit(1);
}
const masterStat = statSync(masterPath);
if ((masterStat.mode & 0o077) !== 0) {
  console.error(`Master env ${masterPath} terlalu terbuka (mode ${(masterStat.mode & 0o777).toString(8)}); jalankan chmod 600 dulu.`);
  process.exit(1);
}
const shared = readEnvFile(masterPath);
const missingRequired = REQUIRED_SHARED.filter((key) => !Object.hasOwn(shared, key) || shared[key] === "");
if (missingRequired.length) {
  console.error(`Master kurang variable wajib (nama saja): ${missingRequired.join(", ")}`);
  process.exit(1);
}

const missingOptional = new Set();
const tokens = { SLUG: slug, DOMAIN: domain };
const output = readFileSync(templatePath, "utf8").replace(/@([A-Z][A-Z0-9_]*)@/g, (_token, key) => {
  if (Object.hasOwn(tokens, key)) return key === "SLUG" ? slug : shellQuote(domain);
  // Hanya master yang menjadi sumber nilai bersama; JANGAN fallback ke process.env.
  if (Object.hasOwn(shared, key)) return shellQuote(shared[key]);
  missingOptional.add(key);
  return '""';
});

mkdirSync(destDir, { recursive: true, mode: 0o700 });
const tmp = `${target}.tmp-${process.pid}`;
writeFileSync(tmp, output, { mode: 0o600 });
renameSync(tmp, target);
chmodSync(target, 0o600);

console.log(`Dibuat: ${target} (chmod 600; local-only, jangan di-commit/di-rsync) — domain ${domain}`);
if (missingOptional.size) {
  console.warn(`Variable bersama opsional kosong (nama saja): ${[...missingOptional].sort().join(", ")}`);
}
console.log("Isi bagian SITE_* untuk klien ini. Key sandbox DOKU/RajaOngkir disalin dari master untuk draft; jangan salin .env production klien lain.");
