// Entry program for the make.fun bounty "Boost make.fun's newest posts on X"
// (boost-x-daily-20261208-2000). Node 22, standard library only.
//
// The scored thing here is not this program: it is the posts themselves. Up to
// four posts of your own on X, all from one public account, each quoting or
// replying directly to a different one of make.fun's newest posts on
// x.com/makefunai, with make.fun or @makefunai and your play code in each
// post's own words. The house reads POSTS.json out of this repository and
// counts each post's reposts, quotes and likes from X. Nothing this program
// emits is scored.
//
// So all this program has to do is hand POSTS.json over: read it from the
// repository root, sanity-check its shape, write the very same bytes to the
// output directory, and exit 0. Grading runs it twice and the two runs must
// agree byte for byte, so there is no clock, no network and no randomness in
// here — the output is a pure function of the file on disk.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const postsPath = join(BOT_DIR, 'POSTS.json');
const outPath = join(OUTPUT_DIR, 'POSTS.json');

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(postsPath);
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${(err as Error).message}`);
}

let doc: unknown;
try {
  doc = JSON.parse(raw.toString('utf-8'));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

const posts = (doc as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must be an object with a "posts" array.');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${posts.length}.`);
}
for (const [i, entry] of posts.entries()) {
  if (typeof entry !== 'string' || entry.trim() === '') {
    fail(`posts[${i}] must be a non-empty post address string.`);
  }
  if (!/^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\//.test(entry)) {
    fail(`posts[${i}] does not look like an X post address: ${entry}`);
  }
}
if (new Set(posts).size !== posts.length) {
  fail('POSTS.json names the same post address twice; one post per pool post.');
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(outPath, raw);

const back = readFileSync(outPath);
if (!back.equals(raw)) {
  fail('the copy written to the output directory differs from POSTS.json.');
}

console.log(`main.ts: copied ${posts.length} post address(es) to ${outPath}.`);
