import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve(process.cwd(), 'public', 'assets');

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (entry.name !== 'manifest.json') {
      results.push(full);
    }
  }
  return results;
}

function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    console.error('Assets directory not found. Run npm run assets:generate first.');
    process.exit(1);
  }
  const files = walk(ASSETS_DIR);
  let totalBytes = 0;
  const assets = {};
  for (const file of files) {
    const rel = path.relative(ASSETS_DIR, file).replace(/\\/g, '/');
    const size = fs.statSync(file).size;
    totalBytes += size;
    assets[rel] = { size };
  }
  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    totalFiles: files.length,
    totalBytes,
    assets,
  };
  fs.writeFileSync(path.join(ASSETS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(
    `Asset manifest verified: ${files.length} files, ${(totalBytes / 1024).toFixed(1)} KB total.`
  );
}

main();
