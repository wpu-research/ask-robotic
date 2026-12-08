#!/usr/bin/env node
// Pyodide çalışma zamanını ve kullanılan paketleri public/pyodide/v<sürüm>/full/ altına indirir (repo'ya commit edilmez, .gitignore'da).
// Paket listesi koddan çıkarılır: `macxPyodide.load([...])` / `loadPackages(py, [...])` / `loadPackage(...)` çağrıları + pyodide.config.json "extraPackages".
// Kullanım: node scripts/fetch-pyodide.mjs [--strict] [--force]
//   varsayılan (soft): ağ yoksa uyarır, çıkış kodu 0 (tarayıcı CDN'e yedek düşer). --strict: hata olursa 1 ile çıkar (Dockerfile).
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const cfg = JSON.parse(readFileSync(join(root, 'pyodide.config.json'), 'utf8'))
const strict = process.argv.includes('--strict')
const force = process.argv.includes('--force')
const CORE = ['pyodide.js', 'pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) { if (!['node_modules', '.next', 'v' + cfg.version].includes(e.name) && !/^v\d/.test(e.name)) yield* walk(p) }
    else if (/\.(ts|tsx|js|mjs)$/.test(e.name) && !/\.test\.|^loader\.js$/.test(e.name)) yield p
  }
}

export function scanPackages() {
  const found = new Set(cfg.extraPackages)
  for (const dir of ['src', 'public/pyodide']) {
    for (const f of walk(join(root, dir))) {
      const txt = readFileSync(f, 'utf8')
      for (const m of txt.matchAll(/(?:loadPackages?|macxPyodide\.load)\(\s*(?:py,\s*)?(\[[^\]]*\]|'[^']+'|"[^"]+")/g)) for (const n of m[1].matchAll(/['"]([^'"]+)['"]/g)) found.add(n[1])
    }
  }
  return [...found].sort()
}

async function get(url, tries = 4) {
  let err
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url)
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`)
      return Buffer.from(await r.arrayBuffer())
    } catch (e) { err = e; await new Promise((r) => setTimeout(r, 1000 * (i + 1))) }
  }
  throw err
}

async function main() {
  const out = join(root, 'public', 'pyodide', `v${cfg.version}`, 'full')
  const pkgs = scanPackages()
  const marker = join(out, '.complete')
  const stamp = JSON.stringify({ v: cfg.version, pkgs })
  if (!force && existsSync(marker) && readFileSync(marker, 'utf8') === stamp) { console.log(`[pyodide] hazır: ${out}`); return }
  mkdirSync(out, { recursive: true })
  const base = cfg.cdn
  console.log(`[pyodide] v${cfg.version} indiriliyor; paketler: ${pkgs.join(', ') || '(yok)'}`)
  const lockBuf = await get(base + 'pyodide-lock.json')
  const lock = JSON.parse(lockBuf.toString('utf8'))
  const P = lock.packages
  const find = (n) => P[n.toLowerCase()] ?? Object.values(P).find((p) => p.name.toLowerCase() === n.toLowerCase())
  const closure = new Map()
  const add = (n) => {
    const p = find(n)
    if (!p) throw new Error(`Pyodide paket listesinde yok: ${n}`)
    if (closure.has(p.name)) return
    closure.set(p.name, p)
    p.depends.forEach(add)
  }
  pkgs.forEach(add)
  writeFileSync(join(out, 'pyodide-lock.json'), lockBuf)
  const jobs = [...CORE.filter((f) => f !== 'pyodide-lock.json').map((f) => ({ f })), ...[...closure.values()].map((p) => ({ f: p.file_name, sha: p.sha256 }))]
  let total = lockBuf.length
  for (const { f, sha } of jobs) {
    const dest = join(out, f)
    if (!force && existsSync(dest) && (!sha || createHash('sha256').update(readFileSync(dest)).digest('hex') === sha)) { total += statSync(dest).size; continue }
    const buf = await get(base + f)
    if (sha && createHash('sha256').update(buf).digest('hex') !== sha) throw new Error(`sha256 uyuşmuyor: ${f}`)
    writeFileSync(dest, buf)
    total += buf.length
  }
  writeFileSync(marker, stamp)
  console.log(`[pyodide] tamam: ${jobs.length + 1} dosya, ${(total / 1048576).toFixed(1)} MB -> ${out}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`[pyodide] indirme başarısız: ${e.message}`)
    if (strict) process.exit(1)
    console.error('[pyodide] devam ediliyor: tarayıcı Pyodide\'i CDN\'den (jsdelivr) yükleyecek.')
  })
}
