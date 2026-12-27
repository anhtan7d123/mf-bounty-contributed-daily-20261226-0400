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
  const uniqueUrls = [...new Set(parsed.bounties.map((u) => String(u).trim().replace(/\/+$/, '')).filter(Boolean))];
  const BOUNTY_URL = /^https:\/\/make\.fun\/bounty\/[a-z0-9][a-z0-9-]*$/;
  for (const url of uniqueUrls) {
    if (!BOUNTY_URL.test(url)) {
      throw new Error(`Invalid bounty URL: ${url}`);
    }
    // The rules forbid naming this contributed bounty itself or a house bounty.
    const slug = url.slice('https://make.fun/bounty/'.length);
    if (slug.startsWith('bounty-contributed-') || !slug.startsWith('u-')) {
      throw new Error(`Not a user-launched bounty: ${url}`);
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
