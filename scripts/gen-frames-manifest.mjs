#!/usr/bin/env node
/**
 * Pindai public/frames dan tulis manifest.json.
 * Entri lama dipertahankan (nama, tag, slot manual) selama nama file sama.
 *
 * Pakai: npm run frames:index
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const framesDir = path.join(root, 'public', 'frames');
const manifestPath = path.join(framesDir, 'manifest.json');
const extensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);

if (!fs.existsSync(framesDir)) {
  console.error(`Folder tidak ditemukan: ${framesDir}`);
  process.exit(1);
}

let existing = { frames: [] };
if (fs.existsSync(manifestPath)) {
  try {
    existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    console.warn('manifest.json lama tidak bisa dibaca, mulai baru.');
  }
}

const previous = new Map();
for (const entry of Array.isArray(existing.frames) ? existing.frames : []) {
  if (entry && typeof entry.file === 'string') previous.set(entry.file, entry);
}

function titleFromFile(file) {
  return file
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const files = fs
  .readdirSync(framesDir)
  .filter((file) => extensions.has(path.extname(file).toLowerCase()))
  .sort();

const frames = files.map((file) => {
  const prev = previous.get(file);
  if (prev) return { ...prev, file };
  return { file, name: titleFromFile(file) };
});

fs.writeFileSync(manifestPath, `${JSON.stringify({ frames }, null, 2)}\n`, 'utf8');
console.log(`manifest.json ditulis: ${frames.length} frame.`);
