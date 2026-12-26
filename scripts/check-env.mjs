#!/usr/bin/env node
// Preflight .env klien: cek stage/mode vs kunci tanpa mencetak nilai secret.
import { existsSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const slug = process.argv[2] ?? "";
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error("Pakai: node scripts/check-env.mjs <slug> [path-ke-.env]");
  process.exit(2);
}
const envPath = process.argv[3] ?? path.join(os.homedir(), "Documents", "imports", slug, ".env");
const masterPath = process.env.HOPER_MASTER_ENV || path.join(os.homedir(), ".config", "hoper", "generate-new.env");

function parse(file) {
  const values = {};
  if (!existsSync(file)) return values;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = raw.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      const q = v[0]; v = v.slice(1, -1);
      if (q === '"') v = v.replace(/\\(["\\$`])/g, "$1");
    }
    values[m[1]] = v;
  }
  return values;
}

if (!existsSync(envPath)) {
  console.error(`Tidak ada: ${envPath}`);
  process.exit(1);
}
const mode = statSync(envPath).mode & 0o777;
if ((mode & 0o077) !== 0) console.warn(`PERINGATAN: mode ${envPath} = ${mode.toString(8)}; harus 600.`);
const env = parse(envPath);
const master = parse(masterPath);
const failures = [];
const warnings = [];
const stage = env.SITE_STAGE || "";
const siteMode = env.SITE_MODE || "";
if (!["draft", "production"].includes(stage)) failures.push("SITE_STAGE harus draft|production");
if (!["profil-katalog", "toko", "profil"].includes(siteMode)) failures.push("SITE_MODE tidak dikenal");
if (env.SITE_SLUG !== slug) warnings.push(`SITE_SLUG (${env.SITE_SLUG ?? "kosong"}) != argumen (${slug})`);
if (!env.SITE_DOMAIN) failures.push("SITE_DOMAIN kosong");

const dokuUsed = siteMode === "toko";
if (stage === "draft") {
  if (dokuUsed && env.DOKU_ENV && env.DOKU_ENV !== "sandbox") failures.push("Draft harus DOKU_ENV=sandbox");
  if (dokuUsed && master.DOKU_CLIENT_ID && env.DOKU_CLIENT_ID && env.DOKU_CLIENT_ID !== master.DOKU_CLIENT_ID) {
    warnings.push("Draft DOKU_CLIENT_ID berbeda dari sandbox master (pastikan memang disengaja)");
  }
} else if (stage === "production") {
  if (dokuUsed) {
    if (env.DOKU_ENV !== "production") failures.push("Production + mode toko wajib DOKU_ENV=production");
    for (const key of ["DOKU_CLIENT_ID", "DOKU_SECRET_KEY", "DOKU_BASE_URL"]) {
      if (!env[key]) failures.push(`${key} production kosong`);
    }
    if (master.DOKU_CLIENT_ID && env.DOKU_CLIENT_ID === master.DOKU_CLIENT_ID) {
      failures.push("DOKU_CLIENT_ID production sama dengan sandbox master");
    }
    if (master.DOKU_SECRET_KEY && env.DOKU_SECRET_KEY === master.DOKU_SECRET_KEY) {
      failures.push("DOKU_SECRET_KEY production sama dengan sandbox master");
    }
    if (master.RAJAONGKIR_API_KEY && env.RAJAONGKIR_API_KEY === master.RAJAONGKIR_API_KEY) {
      warnings.push("RAJAONGKIR_API_KEY production masih sama dengan key draft master (ganti bila klien punya key production)");
    }
  }
}
for (const key of ["HOPER_GEN_ODOO_CONTAINER", "HOPER_GEN_ODOO_DB_CONTAINER", "HOPER_GEN_PG_USER", "HOPER_GEN_ODOO_ADDONS_DIR", "HOPER_GEN_ODOO_DATA_DIR", "HOPER_GEN_ODOO_CONF"]) {
  if (!env[key]) warnings.push(`${key} kosong`);
}
for (const [key, value] of Object.entries(env)) {
  if (value && /[\r\n]/.test(value)) failures.push(`${key} berisi newline`);
}
console.log(`check-env ${slug}: stage=${stage || "?"} mode=${siteMode || "?"} doku=${env.DOKU_ENV || "-"}`);
for (const w of warnings) console.log(`warn: ${w}`);
for (const f of failures) console.log(`FAIL: ${f}`);
if (failures.length) process.exit(1);
console.log("OK (nilai secret tidak ditampilkan)");
