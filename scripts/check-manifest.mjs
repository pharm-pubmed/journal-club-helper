// Guards SPEC.ja.md §5: the shipped permission set is fixed.
// CI fails if the built manifest drifts, so a stray "tabs" or "scripting" can
// never reach the Chrome Web Store unnoticed (issue #3).
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const MANIFEST = '.output/chrome-mv3/manifest.json';

const EXPECTED = {
  // activeTab was dropped after the #25 manual QA: it is provably unused and one
  // fewer permission is worth having at store review. See HANDOVER §7.
  permissions: ['storage', 'sidePanel'],
  host_permissions: ['https://pubmed.ncbi.nlm.nih.gov/*'],
  // The AI provider hosts return with the v0.2 features that request them (#34,
  // #35). Declaring a host the code cannot reach is a question at review with no
  // answer in the binary. See CHROMEWEBSTORE.md.
  optional_host_permissions: ['https://eutils.ncbi.nlm.nih.gov/*'],
};

const FORBIDDEN = [
  'tabs',
  'scripting',
  '<all_urls>',
  'webRequest',
  'cookies',
  'history',
  'activeTab',
];

const sorted = (xs) => [...(xs ?? [])].sort();
const eq = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'));
const problems = [];

for (const [key, expected] of Object.entries(EXPECTED)) {
  if (!eq(manifest[key], expected)) {
    problems.push(
      `${key} drifted.\n  expected: ${JSON.stringify(sorted(expected))}\n  actual:   ${JSON.stringify(sorted(manifest[key]))}`,
    );
  }
}

const everything = [
  ...(manifest.permissions ?? []),
  ...(manifest.optional_permissions ?? []),
  ...(manifest.host_permissions ?? []),
  ...(manifest.optional_host_permissions ?? []),
  ...(manifest.content_scripts ?? []).flatMap((cs) => cs.matches ?? []),
];
for (const entry of everything) {
  if (FORBIDDEN.includes(entry)) problems.push(`forbidden permission present: ${entry}`);
}

// #43: `side_panel.default_path` makes the panel global, and a global panel
// follows the reader onto every other site. Chrome will not honour a per-tab
// disable over it — verified in Chrome 153 — so the key's absence is what keeps
// the panel on PubMed tabs. WXT derives it from the sidepanel entrypoint and a
// hook in wxt.config.ts deletes it again; if that hook ever stops running, the
// bug comes back silently, with nothing failing but the reader's window.
if (manifest.side_panel !== undefined) {
  problems.push(
    `side_panel must not be declared (#43), got ${JSON.stringify(manifest.side_panel)}`,
  );
}

if (manifest.minimum_chrome_version !== '116') {
  problems.push(
    `minimum_chrome_version must be "116" (issue #1 B6), got ${manifest.minimum_chrome_version}`,
  );
}

// The store takes the listing's name and summary from here (#27), one per
// language in _locales (#82). Chrome caps the summary at 132 characters and
// the name at 75. PubMed is a trademark of HHS, so the name leaves it out
// (decided 2026-11-15); the summary may still say which site the extension
// works on.
const LOCALES_DIR = join(dirname(MANIFEST), '_locales');
const LOCALES = ['en', 'ja'];
if (manifest.default_locale !== 'en') {
  problems.push(`default_locale must be "en", got ${manifest.default_locale}`);
}
for (const locale of LOCALES) {
  let messages;
  try {
    messages = JSON.parse(readFileSync(join(LOCALES_DIR, locale, 'messages.json'), 'utf8'));
  } catch (error) {
    problems.push(`_locales/${locale}/messages.json is missing or not JSON: ${error.message}`);
    continue;
  }
  const resolve = (value) =>
    typeof value === 'string'
      ? value.replace(/__MSG_(\w+)__/g, (_, key) => messages[key]?.message ?? `<missing ${key}>`)
      : value;
  const name = resolve(manifest.name);
  const description = resolve(manifest.description);
  for (const [field, value] of [
    ['name', name],
    ['short_name', resolve(manifest.short_name)],
    ['description', description],
    ['action.default_title', resolve(manifest.action?.default_title)],
  ]) {
    if (typeof value !== 'string' || value.includes('<missing')) {
      problems.push(`${locale}: ${field} does not resolve, got ${JSON.stringify(value)}`);
    }
  }
  if (typeof description !== 'string' || [...description].length > 132) {
    problems.push(
      `${locale}: description must be at most 132 characters (store summary), got ${description?.length}`,
    );
  }
  if (typeof name !== 'string' || [...name].length > 75) {
    problems.push(`${locale}: name must be at most 75 characters, got ${name?.length}`);
  }
  if (/pubmed/i.test(name ?? '')) {
    problems.push(`${locale}: name must not contain "PubMed" (STORE-LISTING.md), got "${name}"`);
  }
}

if (problems.length > 0) {
  console.error('Manifest guard failed (SPEC.ja.md §5):\n\n' + problems.join('\n\n'));
  process.exit(1);
}

console.log('Manifest guard passed: permissions, name and summary match the spec.');
