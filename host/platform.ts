// The few things that differ between machines.
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

export const root = resolve(import.meta.dirname, '..');
export const WIN = process.platform === 'win32';
const local = join(root, 'node_modules/bun/bin/bun.exe');
/** Bundler. SKETCHBOOK_BUN wins, then the copy npm installed, then bun on PATH. */
export const BUN = process.env.SKETCHBOOK_BUN || process.env.OPENMOG_BUN || (existsSync(local) ? local : 'bun');
/** A path with forward slashes, for output that is compared as text. */
export const slash = (p: string) => p.split(sep).join('/');
/** Agents read errors in their context, so print the reason and skip the stack. SKETCHBOOK_DEBUG=1 shows it all. */
export function plainErrors() {
  if (process.env.SKETCHBOOK_DEBUG) return;
  process.on('uncaughtException', (e: Error & { stderr?: string | Buffer }) => {
    const inner = String(e.stderr ?? '').match(/^\w*Error: ([\s\S]*?)(?=\n\s+at |\n\nNode\.js|$)/m)?.[1];
    console.error('sketchbook: ' + (inner ?? e.message).trim());
    process.exit(1);
  });
}
