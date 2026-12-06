import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyValueStore } from '../../src/lib/kv-store';
import { createMemoryStore, getStore, setStore } from '../../src/lib/kv-store';
import {
  EXPORT_SCHEMA_VERSION,
  MAX_APPRAISALS,
  MAX_APPRAISAL_BYTES,
  UNREADABLE_PREFIX,
  appraisalKey,
  countUnreadableAppraisals,
  deleteAllAppraisals,
  deleteAppraisal,
  exportAll,
  importAll,
  listAppraisals,
  loadAppraisal,
  loadSettings,
  saveAppraisal,
  saveLocalePreference,
  saveSettings,
} from '../../src/lib/storage';
import type { Appraisal, Settings } from '../../src/lib/storage';
import { createAutosaveController, restoreAppraisal } from '../../src/ui/hooks/useAutosave';

let store: KeyValueStore;

function makeAppraisal(pmid: string, overrides: Partial<Appraisal> = {}): Appraisal {
  return {
    schemaVersion: 2,
    pmid,
    createdAt: 1_000,
    updatedAt: 1_000,
    citation: {
      title: `Trial ${pmid}`,
      authors: ['Doe J', 'Roe A'],
      journal: 'NEJM',
      year: '2024',
      doi: '10.1000/xyz',
    },
    designDetected: null,
    designOverride: 'rct',
    subtypeOverride: null,
    pico: { p: 'adults', i: 'drug', c: 'placebo', o: 'death' },
    numbers: null,
    validity: { rct: { r1: { verdict: 'yes', note: 'concealed', source: null } } },
    sourceScope: 'abstract',
    info: { funder: 'A charity' },
    bottomLine: 'Looks solid.',
    discussionQuestions: [],
    ...overrides,
  };
}

beforeEach(() => {
  store = createMemoryStore();
  setStore(store);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('kv-store', () => {
  it('round trips values and lists them', async () => {
    await store.set('a', { n: 1 });
    await store.set('b', 'two');
    expect(await store.get<{ n: number }>('a')).toEqual({ n: 1 });
    expect(await store.getAll()).toEqual({ a: { n: 1 }, b: 'two' });
  });

  it('returns undefined for a missing key and removes keys', async () => {
    expect(await store.get('nope')).toBeUndefined();
    await store.set('a', 1);
    await store.set('b', 2);
    await store.remove(['a', 'b']);
    expect(await store.getAll()).toEqual({});
  });

  it('stores a structural copy, so later mutation of the caller object cannot leak in', async () => {
    const value = { list: [1] };
    await store.set('a', value);
    value.list.push(2);
    expect(await store.get<{ list: number[] }>('a')).toEqual({ list: [1] });
  });

  it('setStore swaps the active implementation', async () => {
    const other = createMemoryStore();
    setStore(other);
    expect(getStore()).toBe(other);
  });
});

describe('appraisalKey', () => {
  it('namespaces the PMID', () => {
    expect(appraisalKey('12345678')).toBe('appraisal:12345678');
  });
});

describe('saveAppraisal / loadAppraisal', () => {
  it('preserves an unreadable record before saving without a prior load', async () => {
    const legacy = { ...makeAppraisal('11111111'), schemaVersion: 1 };
    await store.set(appraisalKey('11111111'), legacy);

    await saveAppraisal(makeAppraisal('11111111', { bottomLine: 'New assessment' }));

    expect(await store.get(`${UNREADABLE_PREFIX}11111111`)).toEqual(legacy);
    expect((await loadAppraisal('11111111'))?.bottomLine).toBe('New assessment');
  });

  it('blocks autosave after a quota failure during restore, then retries safely', async () => {
    const legacy = {
      ...makeAppraisal('11111111'),
      schemaVersion: 1,
      bottomLine: 'Old notes '.repeat(500),
    };
    await store.set(appraisalKey('11111111'), legacy);
    const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
    let capacity = bytes(await store.getAll()) + 100;
    setStore({
      ...store,
      async set(key, value) {
        if (bytes({ ...(await store.getAll()), [key]: value }) > capacity) {
          throw new Error('QUOTA_BYTES quota exceeded');
        }
        await store.set(key, value);
      },
    });

    // Restoring releases the form even after a read error. A smaller replacement
    // fits the quota, so safety must be enforced by the write path too.
    await restoreAppraisal('11111111');
    const errors: string[] = [];
    const autosave = createAutosaveController({ onError: (message) => errors.push(message) });
    autosave.schedule(makeAppraisal('11111111', { bottomLine: 'New assessment' }));
    await autosave.flush();

    expect(await store.get(appraisalKey('11111111'))).toEqual(legacy);
    expect(await store.get(`${UNREADABLE_PREFIX}11111111`)).toBeUndefined();
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/preserv|recover|safely/i);

    capacity = Number.POSITIVE_INFINITY;
    autosave.schedule(makeAppraisal('11111111', { bottomLine: 'Retried assessment' }));
    await autosave.flush();
    expect(await store.get(`${UNREADABLE_PREFIX}11111111`)).toEqual(legacy);
    expect((await loadAppraisal('11111111'))?.bottomLine).toBe('Retried assessment');
  });

  it('round trips an appraisal', async () => {
    const a = makeAppraisal('11111111');
    await saveAppraisal(a);
    const loaded = await loadAppraisal('11111111');
    expect(loaded).not.toBeNull();
    expect(loaded?.pico).toEqual(a.pico);
    expect(loaded?.validity).toEqual(a.validity);
    expect(loaded?.citation).toEqual(a.citation);
    expect(loaded?.createdAt).toBe(1_000);
  });

  it('stamps updatedAt on every save', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    await saveAppraisal(makeAppraisal('11111111'));
    const first = await loadAppraisal('11111111');
    expect(first?.updatedAt).toBe(Date.now());

    vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));
    await saveAppraisal(makeAppraisal('11111111'));
    const second = await loadAppraisal('11111111');
    expect(second?.updatedAt).toBe(Date.now());
    expect(second?.updatedAt).toBeGreaterThan(first?.updatedAt ?? 0);
  });

  it('returns null for an unknown PMID', async () => {
    expect(await loadAppraisal('99999999')).toBeNull();
  });

  it('returns null when the stored value is not a valid appraisal', async () => {
    await store.set(appraisalKey('11111111'), { schemaVersion: 2, pmid: '11111111' });
    expect(await loadAppraisal('11111111')).toBeNull();
  });

  it('rejects an unusable PMID instead of writing a junk key', async () => {
    await expect(saveAppraisal(makeAppraisal('not-a-pmid'))).rejects.toThrow();
    expect(Object.keys(await store.getAll())).toHaveLength(0);
  });
});

describe('deleteAppraisal / listAppraisals', () => {
  it('deletes one entry and leaves the others', async () => {
    await saveAppraisal(makeAppraisal('11111111'));
    await saveAppraisal(makeAppraisal('22222222'));
    await deleteAppraisal('11111111');
    expect(await loadAppraisal('11111111')).toBeNull();
    expect(await loadAppraisal('22222222')).not.toBeNull();
  });

  it('lists a summary of each appraisal, newest first', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    await saveAppraisal(makeAppraisal('11111111'));
    vi.setSystemTime(new Date('2026-01-03T00:00:00Z'));
    await saveAppraisal(makeAppraisal('22222222'));

    const list = await listAppraisals();
    expect(list.map((e) => e.pmid)).toEqual(['22222222', '11111111']);
    expect(list[0]?.citation.title).toBe('Trial 22222222');
    // Summary only: the heavy fields stay out of the list view.
    expect(list[0]).not.toHaveProperty('validity');
  });
});

describe('deleteAllAppraisals / countUnreadableAppraisals', () => {
  /** One of each kind of appraisal record, plus two keys that are not appraisals. */
  async function seedEveryKind(): Promise<void> {
    await saveAppraisal(makeAppraisal('11111111'));
    await saveAppraisal(makeAppraisal('22222222'));
    // Set aside by an earlier load, and a v1 record that was never reopened.
    await store.set(`${UNREADABLE_PREFIX}33333333`, { schemaVersion: 1, pmid: '33333333' });
    await store.set(appraisalKey('44444444'), { ...makeAppraisal('44444444'), schemaVersion: 1 });
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 3, exports: 1, aiRuns: 0 },
      locale: 'auto',
    });
    await store.set('another-feature', { kept: true });
  }

  it('counts the records the listing hides', async () => {
    await seedEveryKind();
    expect(await listAppraisals()).toHaveLength(2);
    expect(await countUnreadableAppraisals()).toBe(2);
  });

  it('counts nothing when every record is readable', async () => {
    await saveAppraisal(makeAppraisal('11111111'));
    expect(await countUnreadableAppraisals()).toBe(0);
  });

  it('deletes every appraisal record, readable or not, and keeps the usage counts', async () => {
    await seedEveryKind();

    expect(await deleteAllAppraisals()).toEqual({ deleted: 2, unreadable: 2 });

    const keys = Object.keys(await store.getAll()).sort();
    expect(keys).toEqual(['another-feature', 'settings']);
    expect((await loadSettings()).counters.panelOpens).toBe(3);
    expect(await countUnreadableAppraisals()).toBe(0);
  });

  it('deletes set-aside records when they are all there is', async () => {
    await store.set(`${UNREADABLE_PREFIX}33333333`, { schemaVersion: 1, pmid: '33333333' });
    expect(await listAppraisals()).toHaveLength(0);

    expect(await deleteAllAppraisals()).toEqual({ deleted: 0, unreadable: 1 });
    expect(await store.getAll()).toEqual({});
  });

  it('removes everything in one call', async () => {
    await seedEveryKind();
    const remove = vi.spyOn(store, 'remove');
    await deleteAllAppraisals();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('does nothing on an empty store', async () => {
    expect(await deleteAllAppraisals()).toEqual({ deleted: 0, unreadable: 0 });
  });
});

describe('eviction', () => {
  it(`evicts the oldest entry once the count passes ${MAX_APPRAISALS}`, async () => {
    vi.useFakeTimers();
    for (let i = 0; i < MAX_APPRAISALS; i += 1) {
      vi.setSystemTime(new Date(2026, 0, 1, 0, 0, i));
      await saveAppraisal(makeAppraisal(String(10_000_000 + i)));
    }
    expect(await listAppraisals()).toHaveLength(MAX_APPRAISALS);
    expect(await loadAppraisal('10000000')).not.toBeNull();

    // The 501st save must push out the entry with the oldest updatedAt.
    vi.setSystemTime(new Date(2026, 0, 2));
    await saveAppraisal(makeAppraisal('20000000'));

    const list = await listAppraisals();
    expect(list).toHaveLength(MAX_APPRAISALS);
    expect(await loadAppraisal('10000000')).toBeNull();
    expect(await loadAppraisal('10000001')).not.toBeNull();
    expect(await loadAppraisal('20000000')).not.toBeNull();
  });

  it('never evicts non-appraisal keys', async () => {
    vi.useFakeTimers();
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 3, exports: 1, aiRuns: 0 },
      locale: 'auto',
    });
    for (let i = 0; i <= MAX_APPRAISALS; i += 1) {
      vi.setSystemTime(new Date(2026, 0, 1, 0, 0, i));
      await saveAppraisal(makeAppraisal(String(10_000_000 + i)));
    }
    const settings = await loadSettings();
    expect(settings.counters.panelOpens).toBe(3);
  });
});

describe('size guard', () => {
  it('rejects an appraisal above the per-entry cap with a user-readable message', async () => {
    const huge = makeAppraisal('11111111', { bottomLine: 'x'.repeat(MAX_APPRAISAL_BYTES) });
    await expect(saveAppraisal(huge)).rejects.toThrow(/too large/i);
    await expect(saveAppraisal(huge)).rejects.toThrow(/64 KB/);
    expect(await loadAppraisal('11111111')).toBeNull();
  });

  it('accepts an appraisal just under the cap', async () => {
    const big = makeAppraisal('11111111', { bottomLine: 'x'.repeat(MAX_APPRAISAL_BYTES - 1_000) });
    await expect(saveAppraisal(big)).resolves.toBeUndefined();
    expect(await loadAppraisal('11111111')).not.toBeNull();
  });
});

describe('settings', () => {
  it('returns zeroed defaults when nothing is stored', async () => {
    expect(await loadSettings()).toEqual({
      schemaVersion: 1,
      counters: { panelOpens: 0, exports: 0, aiRuns: 0 },
      locale: 'auto',
    });
  });

  it('round trips settings', async () => {
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 2, exports: 5, aiRuns: 1 },
      locale: 'auto',
    });
    expect((await loadSettings()).counters).toEqual({ panelOpens: 2, exports: 5, aiRuns: 1 });
  });

  it('repairs a partially written settings object', async () => {
    await store.set('settings', { schemaVersion: 1, counters: { exports: 4 } });
    expect((await loadSettings()).counters).toEqual({ panelOpens: 0, exports: 4, aiRuns: 0 });
  });

  // #82: a record from before the language setting reads as `auto`, and an
  // unknown value does not leak through.
  it('reads the language preference, defaulting to auto', async () => {
    await store.set('settings', { schemaVersion: 1, counters: { exports: 4 } });
    expect((await loadSettings()).locale).toBe('auto');
    await store.set('settings', { schemaVersion: 1, counters: {}, locale: 'fr' });
    expect((await loadSettings()).locale).toBe('auto');
    await store.set('settings', { schemaVersion: 1, counters: {}, locale: 'ja' });
    expect((await loadSettings()).locale).toBe('ja');
  });

  it('saves the language without touching the counters', async () => {
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 2, exports: 5, aiRuns: 1 },
      locale: 'auto',
    });
    await saveLocalePreference('ja');
    expect(await loadSettings()).toEqual({
      schemaVersion: 1,
      counters: { panelOpens: 2, exports: 5, aiRuns: 1 },
      locale: 'ja',
    });
  });
});

describe('exportAll', () => {
  it('produces exportedAt, appraisals and settings', async () => {
    await saveAppraisal(makeAppraisal('11111111'));
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 7, exports: 2, aiRuns: 0 },
      locale: 'auto',
    });

    const parsed = JSON.parse(await exportAll());
    expect(typeof parsed.exportedAt).toBe('string');
    expect(parsed.schemaVersion).toBe(EXPORT_SCHEMA_VERSION);
    expect(parsed.appraisals).toHaveLength(1);
    expect(parsed.appraisals[0].pmid).toBe('11111111');
    expect(parsed.appraisals[0].pico).toEqual({ p: 'adults', i: 'drug', c: 'placebo', o: 'death' });
    expect(parsed.settings.counters).toEqual({ panelOpens: 7, exports: 2, aiRuns: 0 });
  });

  it('excludes secrets that a future Settings version may hold', async () => {
    // v0.2 adds `apiKey` / `license` to Settings; the export is an allowlist, so
    // a field nobody remembered to strip can never reach the file.
    await store.set('settings', {
      schemaVersion: 1,
      counters: { panelOpens: 1, exports: 0, aiRuns: 0 },
      apiKey: 'sk-ant-SUPER-SECRET',
      license: { key: 'LIC-SECRET' },
    });
    const json = await exportAll();
    expect(json).not.toContain('sk-ant-SUPER-SECRET');
    expect(json).not.toContain('LIC-SECRET');
    expect(json).not.toContain('apiKey');
    expect(JSON.parse(json).settings).toEqual({
      schemaVersion: 1,
      counters: { panelOpens: 1, exports: 0, aiRuns: 0 },
      locale: 'auto',
    });
  });
});

describe('importAll', () => {
  it('describes an empty backup as empty, not unreadable', async () => {
    await saveAppraisal(makeAppraisal('11111111'));
    const before = await store.getAll();

    await expect(
      importAll(JSON.stringify({ schemaVersion: 2, appraisals: [] }), 'replace'),
    ).rejects.toThrow(/contains no appraisals/i);

    expect(await store.getAll()).toEqual(before);
  });

  it('reports earlier merge writes when preserving a later legacy record fails', async () => {
    const legacy = { ...makeAppraisal('22222222'), schemaVersion: 1 };
    await store.set(appraisalKey('22222222'), legacy);
    setStore({
      ...store,
      async set(key, value) {
        if (key.startsWith(UNREADABLE_PREFIX)) throw new Error('QUOTA_BYTES quota exceeded');
        await store.set(key, value);
      },
    });
    const json = JSON.stringify({
      schemaVersion: 2,
      appraisals: [makeAppraisal('11111111'), makeAppraisal('22222222')],
    });

    await expect(importAll(json, 'merge')).rejects.toThrow(
      /1 appraisal.*written.*not rolled back.*preserved safely/i,
    );

    expect((await store.get<Appraisal>(appraisalKey('11111111')))?.schemaVersion).toBe(2);
    expect(await store.get(appraisalKey('22222222'))).toEqual(legacy);
    expect(await store.get(`${UNREADABLE_PREFIX}22222222`)).toBeUndefined();
  });

  it('reports written appraisals when a later settings write fails', async () => {
    const settings = { schemaVersion: 1, counters: { panelOpens: 7, exports: 2, aiRuns: 0 } };
    await store.set('settings', settings);
    setStore({
      ...store,
      async set(key, value) {
        if (key === 'settings') throw new Error('Settings write failed');
        await store.set(key, value);
      },
    });
    const json = JSON.stringify({
      schemaVersion: 2,
      appraisals: [makeAppraisal('11111111')],
      settings,
    });

    await expect(importAll(json, 'merge')).rejects.toThrow(
      /1 appraisal.*written.*not rolled back.*Settings write failed/i,
    );

    expect((await store.get<Appraisal>(appraisalKey('11111111')))?.schemaVersion).toBe(2);
    expect(await store.get('settings')).toEqual(settings);
  });

  it.each([
    { schemaVersion: 2 },
    { schemaVersion: 2, appraisals: [] },
    { schemaVersion: 2, appraisals: 'invalid' },
    { schemaVersion: 2, appraisals: null },
  ])('rejects an empty or malformed payload before any replacement: %j', async (payload) => {
    await saveAppraisal(makeAppraisal('11111111'));
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 9, exports: 2, aiRuns: 0 },
      locale: 'auto',
    });
    const before = await store.getAll();

    await expect(importAll(JSON.stringify(payload), 'replace')).rejects.toThrow();

    expect(await store.getAll()).toEqual(before);
  });

  async function exportOf(appraisals: Appraisal[], settings?: Settings): Promise<string> {
    const fresh = createMemoryStore();
    setStore(fresh);
    for (const a of appraisals) await saveAppraisal(a);
    if (settings) await saveSettings(settings);
    const json = await exportAll();
    setStore(store);
    return json;
  }

  it('merges: existing entries survive and the file adds its own', async () => {
    const json = await exportOf([makeAppraisal('22222222')]);
    await saveAppraisal(makeAppraisal('11111111'));

    const result = await importAll(json, 'merge');
    expect(result).toEqual({ imported: 1, skipped: 0 });
    expect(await loadAppraisal('11111111')).not.toBeNull();
    expect(await loadAppraisal('22222222')).not.toBeNull();
  });

  it('replaces: everything stored beforehand is dropped', async () => {
    const json = await exportOf([makeAppraisal('22222222')]);
    await saveAppraisal(makeAppraisal('11111111'));

    const result = await importAll(json, 'replace');
    expect(result).toEqual({ imported: 1, skipped: 0 });
    expect(await loadAppraisal('11111111')).toBeNull();
    expect(await loadAppraisal('22222222')).not.toBeNull();
  });

  it('merges without overwriting a newer local edit', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const json = await exportOf([makeAppraisal('11111111', { bottomLine: 'from the file' })]);

    vi.setSystemTime(new Date('2026-02-01T00:00:00Z'));
    await saveAppraisal(makeAppraisal('11111111', { bottomLine: 'edited here' }));

    const result = await importAll(json, 'merge');
    expect(result).toEqual({ imported: 0, skipped: 1 });
    expect((await loadAppraisal('11111111'))?.bottomLine).toBe('edited here');
  });

  it('restores settings from the file', async () => {
    const json = await exportOf([], {
      schemaVersion: 1,
      counters: { panelOpens: 9, exports: 4, aiRuns: 0 },
      locale: 'auto',
    });
    await saveAppraisal(makeAppraisal('11111111'));
    const existing = await store.get(appraisalKey('11111111'));
    await importAll(json, 'replace');
    expect((await loadSettings()).counters).toEqual({ panelOpens: 9, exports: 4, aiRuns: 0 });
    expect(await store.get(appraisalKey('11111111'))).toEqual(existing);
  });

  // A backup restored onto a device that has kept working must not hand back a
  // counter that is lower than the number this device already reached.
  it('merges usage counters by keeping the higher of the two', async () => {
    const json = await exportOf([], {
      schemaVersion: 1,
      counters: { panelOpens: 9, exports: 1, aiRuns: 0 },
      locale: 'auto',
    });
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 2, exports: 7, aiRuns: 0 },
      locale: 'auto',
    });

    await saveAppraisal(makeAppraisal('11111111'));
    const existing = await store.get(appraisalKey('11111111'));
    expect(await importAll(json, 'merge')).toEqual({ imported: 0, skipped: 0, settingsOnly: true });
    expect((await loadSettings()).counters).toEqual({ panelOpens: 9, exports: 7, aiRuns: 0 });
    expect(await store.get(appraisalKey('11111111'))).toEqual(existing);
  });

  it('takes the file counters verbatim in replace mode', async () => {
    const json = await exportOf([], {
      schemaVersion: 1,
      counters: { panelOpens: 1, exports: 1, aiRuns: 0 },
      locale: 'auto',
    });
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 50, exports: 50, aiRuns: 0 },
      locale: 'auto',
    });

    await importAll(json, 'replace');
    expect((await loadSettings()).counters).toEqual({ panelOpens: 1, exports: 1, aiRuns: 0 });
  });

  // A replace removes the settings record before writing the file's back, so
  // the language has to be read first. The settings-only case below never
  // removes it, which is why these two need appraisals in the file.
  it('keeps this browser’s language on a replace that brings appraisals', async () => {
    const json = await exportOf([makeAppraisal('22222222')], {
      schemaVersion: 1,
      counters: { panelOpens: 1, exports: 1, aiRuns: 0 },
      locale: 'en',
    });
    await saveLocalePreference('ja');
    await importAll(json, 'replace');
    expect((await loadSettings()).locale).toBe('ja');
  });

  it('keeps this browser’s language on a replace whose file has no settings', async () => {
    const parsed = JSON.parse(await exportOf([makeAppraisal('22222222')])) as Record<
      string,
      unknown
    >;
    delete parsed['settings'];
    await saveLocalePreference('ja');
    await importAll(JSON.stringify(parsed), 'replace');
    expect((await loadSettings()).locale).toBe('ja');
  });

  // The language belongs to this browser, so a backup never changes it.
  it.each(['merge', 'replace'] as const)('keeps this browser’s language on %s', async (mode) => {
    const json = await exportOf([], {
      schemaVersion: 1,
      counters: { panelOpens: 1, exports: 1, aiRuns: 0 },
      locale: 'en',
    });
    await saveLocalePreference('ja');
    await importAll(json, mode);
    expect((await loadSettings()).locale).toBe('ja');
  });

  it.each([
    {},
    { schemaVersion: 99, counters: { panelOpens: 1, exports: 2, aiRuns: 0 } },
    { schemaVersion: 1, counters: { panelOpens: 'bad', exports: 2, aiRuns: 0 } },
  ])('rejects an empty appraisal list with unreadable settings: %j', async (settings) => {
    await saveAppraisal(makeAppraisal('11111111'));
    await saveSettings({
      schemaVersion: 1,
      counters: { panelOpens: 9, exports: 2, aiRuns: 0 },
      locale: 'auto',
    });
    const before = await store.getAll();

    await expect(
      importAll(JSON.stringify({ schemaVersion: 2, appraisals: [], settings }), 'replace'),
    ).rejects.toThrow(/contains no appraisals/i);

    expect(await store.getAll()).toEqual(before);
  });

  // The critical-appraisal rework changed item ids and the shape of an answer, so
  // a v1 record cannot be read as a v2 one. Nothing had shipped, so it is
  // rejected rather than migrated — silently half-restoring an appraisal would
  // be worse than losing it.
  it('refuses a schemaVersion 1 appraisal instead of half-reading it', async () => {
    const legacy = {
      ...makeAppraisal('12345678'),
      schemaVersion: 1,
      validity: { rct: { 'rct-blinding': { verdict: 'no', note: 'open label' } } },
    };
    await getStore().set(appraisalKey('12345678'), legacy);

    expect(await loadAppraisal('12345678')).toBeNull();
  });

  it('round trips a per-item source override', async () => {
    const a = makeAppraisal('12345678', {
      sourceScope: 'abstract',
      validity: {
        rct: {
          'rct-allocation-concealment': { verdict: 'yes', note: 'IWRS', source: 'full-text' },
          'rct-prespecification': { verdict: 'unclear', note: '', source: null },
        },
      },
    });
    await saveAppraisal(a);

    const back = await loadAppraisal('12345678');
    expect(back?.sourceScope).toBe('abstract');
    expect(back?.validity['rct']?.['rct-allocation-concealment']?.source).toBe('full-text');
    // null is "inherit the appraisal scope" and has to survive as null, not become a string.
    expect(back?.validity['rct']?.['rct-prespecification']?.source).toBeNull();
  });

  // Reported against d18cb78. The export file's own version was left at 1 while
  // each appraisal inside moved to 2, so a pre-rework backup passed the version
  // gate, replace mode deleted everything first, and every appraisal in the file
  // was then skipped as unreadable: imported 0, skipped 1, stored data gone.
  // Refusing to migrate old answers and destroying old records are different
  // decisions, and only the first one was taken deliberately.
  it('refuses a pre-rework export instead of emptying the store for it', async () => {
    const legacyFile = JSON.stringify({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appraisals: [{ ...makeAppraisal('22222222'), schemaVersion: 1 }],
      settings: { schemaVersion: 1, counters: { panelOpens: 3, exports: 1, aiRuns: 0 } },
    });
    await saveAppraisal(makeAppraisal('11111111'));

    await expect(importAll(legacyFile, 'replace')).rejects.toThrow(
      /earlier version|cannot be read/i,
    );
    expect(await loadAppraisal('11111111')).not.toBeNull();
  });

  // The same class of failure with a current-version file whose contents are all
  // unreadable: replace must not empty the store for an import that writes nothing.
  it('does not delete stored appraisals when the file has nothing usable in it', async () => {
    const file = JSON.stringify({
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      appraisals: [{ nonsense: true }, { pmid: 'not-a-pmid' }],
      settings: { schemaVersion: 1, counters: { panelOpens: 0, exports: 0, aiRuns: 0 } },
    });
    await saveAppraisal(makeAppraisal('11111111'));

    await expect(importAll(file, 'replace')).rejects.toThrow();
    expect(await loadAppraisal('11111111')).not.toBeNull();
  });

  it('still replaces when the file does carry readable appraisals', async () => {
    const json = await exportOf([makeAppraisal('22222222')]);
    await saveAppraisal(makeAppraisal('11111111'));

    expect(await importAll(json, 'replace')).toEqual({ imported: 1, skipped: 0 });
    expect(await loadAppraisal('11111111')).toBeNull();
    expect(await loadAppraisal('22222222')).not.toBeNull();
  });

  // A stored record we cannot read is not a record we may overwrite.
  it('sets an unreadable stored appraisal aside rather than letting the next save bury it', async () => {
    const legacy = { ...makeAppraisal('11111111'), schemaVersion: 1 };
    await getStore().set(appraisalKey('11111111'), legacy);

    expect(await loadAppraisal('11111111')).toBeNull();

    const all = await getStore().getAll();
    const quarantined = Object.keys(all).filter((key) => key.includes('11111111'));
    expect(quarantined.some((key) => key !== appraisalKey('11111111'))).toBe(true);
    // And it stays out of the normal listing and the export.
    expect(await listAppraisals()).toHaveLength(0);
    expect(await exportAll()).not.toContain('11111111');
  });

  it('rejects corrupt JSON', async () => {
    await expect(importAll('{ not json', 'merge')).rejects.toThrow(/valid JSON/i);
    await expect(importAll('[]', 'merge')).rejects.toThrow();
    await expect(importAll('null', 'merge')).rejects.toThrow();
  });

  it('rejects an unknown schemaVersion', async () => {
    const json = JSON.stringify({ schemaVersion: 99, exportedAt: 'x', appraisals: [] });
    await expect(importAll(json, 'merge')).rejects.toThrow(/version/i);
  });

  it('skips entries with a bad PMID or a bad schema', async () => {
    const json = JSON.stringify({
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      appraisals: [
        makeAppraisal('11111111'),
        makeAppraisal('../../evil'),
        makeAppraisal('', { pmid: '' }),
        { schemaVersion: 2, pmid: '33333333' },
        'not an object',
      ],
    });
    const result = await importAll(json, 'merge');
    expect(result).toEqual({ imported: 1, skipped: 4 });
    expect(Object.keys(await store.getAll())).toEqual(['appraisal:11111111']);
  });

  it('never writes a key other than appraisal:* and settings', async () => {
    const json = JSON.stringify({
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      appraisals: [makeAppraisal('11111111')],
      settings: { schemaVersion: 1, counters: { panelOpens: 1, exports: 0, aiRuns: 0 } },
      'appraisal:99999999': { hijacked: true },
      apiKey: 'sk-ant-INJECTED',
      __proto__banana: { evil: true },
      license: 'LIC',
    });
    await importAll(json, 'replace');
    expect(Object.keys(await store.getAll()).sort()).toEqual(['appraisal:11111111', 'settings']);
    expect(JSON.stringify(await store.getAll())).not.toContain('INJECTED');
  });

  it('skips an oversized entry instead of failing the whole import', async () => {
    const json = JSON.stringify({
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      appraisals: [
        makeAppraisal('11111111'),
        makeAppraisal('22222222', { bottomLine: 'x'.repeat(MAX_APPRAISAL_BYTES) }),
      ],
    });
    expect(await importAll(json, 'merge')).toEqual({ imported: 1, skipped: 1 });
  });
});

describe('autosave controller', () => {
  it('coalesces a burst of edits into one write', async () => {
    vi.useFakeTimers();
    const writes: Appraisal[] = [];
    const controller = createAutosaveController({
      save: async (a) => {
        writes.push(a);
      },
    });

    controller.schedule(makeAppraisal('11111111', { bottomLine: 'a' }));
    controller.schedule(makeAppraisal('11111111', { bottomLine: 'ab' }));
    controller.schedule(makeAppraisal('11111111', { bottomLine: 'abc' }));

    await vi.advanceTimersByTimeAsync(499);
    expect(writes).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(writes).toHaveLength(1);
    expect(writes[0]?.bottomLine).toBe('abc');
  });

  it('ignores a schedule whose content is unchanged', async () => {
    vi.useFakeTimers();
    let calls = 0;
    const controller = createAutosaveController({
      save: async () => {
        calls += 1;
      },
    });

    controller.schedule(makeAppraisal('11111111', { bottomLine: 'a' }));
    await vi.advanceTimersByTimeAsync(500);
    controller.schedule(makeAppraisal('11111111', { bottomLine: 'a', updatedAt: 123 }));
    await vi.advanceTimersByTimeAsync(500);
    expect(calls).toBe(1);
  });

  it('flush writes the pending edit immediately (panel close must not lose it)', async () => {
    vi.useFakeTimers();
    const writes: Appraisal[] = [];
    const controller = createAutosaveController({
      save: async (a) => {
        writes.push(a);
      },
    });

    controller.schedule(makeAppraisal('11111111', { bottomLine: 'last words' }));
    await controller.flush();
    expect(writes).toHaveLength(1);
    expect(writes[0]?.bottomLine).toBe('last words');

    // Nothing left pending, so the timer firing afterwards writes nothing more.
    await vi.advanceTimersByTimeAsync(1_000);
    expect(writes).toHaveLength(1);
  });

  it('reports a rejected write through onError without looping on the same snapshot', async () => {
    vi.useFakeTimers();
    const errors: string[] = [];
    let attempts = 0;
    const controller = createAutosaveController({
      save: async () => {
        attempts += 1;
        throw new Error('This appraisal is too large to save.');
      },
      onError: (message) => errors.push(message),
    });

    controller.schedule(makeAppraisal('11111111', { bottomLine: 'a' }));
    await vi.advanceTimersByTimeAsync(500);
    expect(errors).toEqual(['This appraisal is too large to save.']);
    expect(attempts).toBe(1);

    // Re-rendering after the error must not retry the identical snapshot.
    controller.schedule(makeAppraisal('11111111', { bottomLine: 'a' }));
    await vi.advanceTimersByTimeAsync(500);
    expect(attempts).toBe(1);

    // The next real edit does try again.
    controller.schedule(makeAppraisal('11111111', { bottomLine: 'ab' }));
    await vi.advanceTimersByTimeAsync(500);
    expect(attempts).toBe(2);
    expect(errors).toHaveLength(2);
  });

  it('writes through to storage by default', async () => {
    vi.useFakeTimers();
    const controller = createAutosaveController();
    controller.schedule(makeAppraisal('11111111'));
    await controller.flush();
    expect(await loadAppraisal('11111111')).not.toBeNull();
  });

  it('prime records the baseline without writing, and flushes a pending write first', async () => {
    vi.useFakeTimers();
    const writes: Appraisal[] = [];
    const controller = createAutosaveController({
      save: async (a) => {
        writes.push(a);
      },
    });

    controller.schedule(makeAppraisal('11111111', { bottomLine: 'unsaved edit' }));
    await controller.prime(makeAppraisal('22222222'));
    expect(writes.map((w) => w.pmid)).toEqual(['11111111']);

    await vi.advanceTimersByTimeAsync(1_000);
    expect(writes).toHaveLength(1);
  });
});

describe('discussion questions and talk length (#83)', () => {
  it('reads an appraisal saved before the talk length existed', async () => {
    const old = makeAppraisal('31111111');
    expect('talkMinutes' in old).toBe(false);
    await store.set(appraisalKey('31111111'), old);
    const back = await loadAppraisal('31111111');
    expect(back).not.toBeNull();
    expect(back?.talkMinutes).toBeUndefined();
  });

  it('round trips the kept questions and the talk length', async () => {
    await saveAppraisal(
      makeAppraisal('32222222', { discussionQuestions: ['Why stop early?', ''], talkMinutes: 15 }),
    );
    const back = await loadAppraisal('32222222');
    expect(back?.discussionQuestions).toEqual(['Why stop early?', '']);
    expect(back?.talkMinutes).toBe(15);
  });

  it.each([
    ['a talk length that is not offered', 7],
    ['a talk length stored as text', '10'],
  ])('reads %s as off instead of losing the appraisal', async (_name, minutes) => {
    await store.set(appraisalKey('33333333'), {
      ...makeAppraisal('33333333'),
      talkMinutes: minutes,
    });
    expect(await loadAppraisal('33333333')).not.toBeNull();
    const parsed = JSON.parse(await exportAll());
    expect(parsed.appraisals[0].talkMinutes).toBe(0);
  });

  it('refuses a question that is not text', async () => {
    await store.set(appraisalKey('33333334'), {
      ...makeAppraisal('33333334'),
      discussionQuestions: ['ok', 42],
    });
    expect(await loadAppraisal('33333334')).toBeNull();
  });

  it('exports both, writing 0 for a record that never had a talk length', async () => {
    await store.set(appraisalKey('34444444'), makeAppraisal('34444444'));
    await saveAppraisal(
      makeAppraisal('35555555', { discussionQuestions: ['Q1'], talkMinutes: 20 }),
    );
    const parsed = JSON.parse(await exportAll());
    const byPmid = Object.fromEntries((parsed.appraisals as Appraisal[]).map((a) => [a.pmid, a]));
    expect(byPmid['34444444']?.talkMinutes).toBe(0);
    expect(byPmid['35555555']?.talkMinutes).toBe(20);
    expect(byPmid['35555555']?.discussionQuestions).toEqual(['Q1']);
  });

  it('imports a backup whose appraisals have no talk length', async () => {
    const json = JSON.stringify({
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: '2026-11-01T00:00:00.000Z',
      appraisals: [makeAppraisal('36666666')],
    });
    expect(await importAll(json, 'merge')).toEqual({ imported: 1, skipped: 0 });
    expect(await loadAppraisal('36666666')).not.toBeNull();
  });
});
