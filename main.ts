import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? SCRIPT_DIR;
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

interface BountyManifest {
  bounties: string[];
}

function loadManifest(baseDir: string): BountyManifest {
  const sourcePath = join(baseDir, 'BOUNTY.json');
  const raw = readFileSync(sourcePath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<BountyManifest>;
  if (!Array.isArray(parsed.bounties) || parsed.bounties.length === 0) {
    throw new Error('BOUNTY.json must contain a non-empty bounties array');
  }
  const uniqueUrls = [...new Set(parsed.bounties.map((u) => u.trim()).filter(Boolean))];
  for (const url of uniqueUrls) {
    if (!url.startsWith('https://make.fun/bounty/')) {
      throw new Error(`Invalid bounty URL: ${url}`);
    }
  }
  return { bounties: uniqueUrls };
}

function main(): void {
  try {
    const manifest = loadManifest(BOT_DIR);
    mkdirSync(OUTPUT_DIR, { recursive: true });
    const targetPath = join(OUTPUT_DIR, 'BOUNTY.json');
    writeFileSync(targetPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    console.log(`Wrote ${manifest.bounties.length} paid bounty URL(s) to ${targetPath}`);
  } catch (err) {
    console.error(`Failed to emit BOUNTY.json from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
}

main();
