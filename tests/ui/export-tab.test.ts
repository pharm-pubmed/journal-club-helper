// @vitest-environment happy-dom
/**
 * The Export tab's discussion questions and presenter outline (#83): a draft
 * reaches the summary only once the reader keeps it, the kept list can be
 * edited, reordered and pruned, and the talk length adds the outline. The tab,
 * the store and the summary builder are the real ones.
 */
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Appraisal, PubMedArticle } from '../../src/lib/types';
import { applyPreference } from '../../src/ui/i18n';
import { actions, initialState, store, toAppraisal } from '../../src/ui/store';
import { ExportTab } from '../../src/ui/tabs/ExportTab';

const ARTICLE: PubMedArticle = {
  pmid: '99999997',
  title: 'A trial',
  abstract: 'Patients were randomly assigned.',
  abstractSections: [],
  publicationTypes: [],
  meshTerms: [],
  authors: [],
  journal: '',
  year: '',
  doi: null,
  source: 'dom',
};

const CONCEALMENT_DRAFT =
  'Allocation concealment was judged Unclear, with the note "Not described". What would settle it, and would our reading change if it turned out to be a problem?';
const RCT_PROMPT = 'Is the comparator the care our own patients would otherwise receive?';

async function mount(): Promise<void> {
  await act(() => {
    actions.setArticle(ARTICLE);
    actions.setClassification({ design: 'rct', subtype: null, confidence: 'high', evidence: [] });
    actions.setValidityAnswer('rct', 'rct-allocation-concealment', {
      verdict: 'unclear',
      note: 'Not described',
    });
    render(h(ExportTab, null), document.body);
  });
}

const preview = (): string => document.querySelector('.export__preview')?.textContent ?? '';
const drafts = (): HTMLLIElement[] => [
  ...document.querySelectorAll<HTMLLIElement>('.export__draft'),
];
const kept = (): string[] =>
  [...document.querySelectorAll<HTMLTextAreaElement>('.export__question textarea')].map(
    (t) => t.value,
  );

async function addDraft(text: string): Promise<void> {
  const draft = drafts().find(
    (li) => li.querySelector('.export__draft-text')?.textContent === text,
  );
  if (!draft) throw new Error(`no draft "${text}"`);
  await act(() => draft.querySelector('button')?.click());
}

async function click(label: string): Promise<void> {
  const button = document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (!button) throw new Error(`no button "${label}"`);
  await act(() => button.click());
}

beforeEach(() => {
  store.set({ ...initialState() });
});

afterEach(async () => {
  render(null, document.body);
  await act(() => applyPreference('en'));
});

it('offers drafts but exports none until one is kept', async () => {
  await mount();
  expect(drafts().map((li) => li.querySelector('.export__draft-text')?.textContent)).toEqual([
    CONCEALMENT_DRAFT,
    RCT_PROMPT,
  ]);
  expect(kept()).toEqual([]);
  expect(preview()).not.toContain('Allocation concealment was judged');
  expect(preview()).toMatch(/## Discussion questions\n\n1\.\n2\.\n3\./);

  await addDraft(RCT_PROMPT);
  expect(kept()).toEqual([RCT_PROMPT]);
  expect(preview()).toContain(`1. ${RCT_PROMPT}`);
  // A kept draft cannot be added twice.
  const button = drafts()[1]!.querySelector('button')!;
  expect(button.disabled).toBe(true);
  expect(button.textContent).toBe('Added');
});

it('edits, reorders and deletes the kept questions, and adds one of the reader’s own', async () => {
  await mount();
  await addDraft(CONCEALMENT_DRAFT);
  await addDraft(RCT_PROMPT);
  await act(() =>
    document.querySelector<HTMLButtonElement>('.export__discussion > button')?.click(),
  );
  expect(kept()).toEqual([CONCEALMENT_DRAFT, RCT_PROMPT, '']);

  const third = document.querySelector<HTMLTextAreaElement>('#jch-question-3')!;
  await act(() => {
    third.value = 'Would we change practice?';
    third.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await click('Move question 3 up');
  expect(kept()).toEqual([CONCEALMENT_DRAFT, 'Would we change practice?', RCT_PROMPT]);
  await click('Delete question 1');
  expect(kept()).toEqual(['Would we change practice?', RCT_PROMPT]);
  // The deleted draft is offered again.
  expect(drafts()[0]!.querySelector('button')!.disabled).toBe(false);

  const first = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Move question 1 up"]',
  );
  expect(first?.disabled).toBe(true);
  expect(preview()).toContain(`1. Would we change practice?\n2. ${RCT_PROMPT}`);
});

it('adds the presenter outline for the chosen length, and removes it when turned off', async () => {
  await mount();
  const select = document.querySelector<HTMLSelectElement>('#jch-talk-minutes')!;
  expect([...select.options].map((o) => o.textContent)).toEqual([
    'Off',
    '5 minutes',
    '10 minutes',
    '15 minutes',
    '20 minutes',
  ]);
  expect(preview()).not.toContain('Presenter outline');

  await act(() => {
    select.value = '15';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(store.get().talkMinutes).toBe(15);
  expect(preview()).toContain('## Presenter outline (15 minutes)');
  expect(preview()).toContain('| 12:00–15:00 | Discussion questions | Questions from the group |');

  await act(() => {
    select.value = '0';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(preview()).not.toContain('Presenter outline');
});

it('saves both with the appraisal and restores them, and reads an older record as off', async () => {
  await mount();
  await addDraft(RCT_PROMPT);
  await act(() => actions.setTalkMinutes(10));
  const saved = toAppraisal(store.get(), 0)!;
  expect(saved.discussionQuestions).toEqual([RCT_PROMPT]);
  expect(saved.talkMinutes).toBe(10);

  await act(() => actions.discardAppraisal());
  expect(store.get().discussionQuestions).toEqual([]);
  expect(store.get().talkMinutes).toBe(0);

  await act(() => actions.hydrateFrom(saved));
  expect(kept()).toEqual([RCT_PROMPT]);
  expect(document.querySelector<HTMLSelectElement>('#jch-talk-minutes')!.value).toBe('10');

  const older: Appraisal = { ...saved };
  delete older.talkMinutes;
  await act(() => actions.hydrateFrom(older));
  expect(store.get().talkMinutes).toBe(0);
});

it('writes the drafts and the controls in Japanese', async () => {
  await mount();
  await act(() => applyPreference('ja'));
  const texts = drafts().map((li) => li.querySelector('.export__draft-text')?.textContent ?? '');
  expect(texts[0]).toContain('は「不明」と判定しました（メモ：Not described）。');
  expect(texts[1]).toBe('比較対照は、自分たちの患者がふだん受けている治療と同じですか？');
  expect(document.querySelector('.export__discussion legend')?.textContent).toBe('議論したい問い');
  expect(
    [...document.querySelectorAll<HTMLOptionElement>('#jch-talk-minutes option')].map(
      (o) => o.textContent,
    ),
  ).toEqual(['なし', '5 分', '10 分', '15 分', '20 分']);
});

it('keeps a draft marked Added after the kept copy is edited, and across a language switch', async () => {
  await mount();
  await addDraft(RCT_PROMPT);
  const first = document.querySelector<HTMLTextAreaElement>('#jch-question-1')!;
  await act(() => {
    first.value = `${RCT_PROMPT} In our ICU?`;
    first.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(drafts()[1]!.querySelector('button')!.disabled).toBe(true);
  await act(() => applyPreference('ja'));
  expect(drafts()[1]!.querySelector('button')!.textContent).toBe('追加済み');
  expect(drafts()[0]!.querySelector('button')!.textContent).toBe('追加');
});

it('moves focus to the question that was added, moved or left after a delete', async () => {
  await mount();
  await addDraft(CONCEALMENT_DRAFT);
  expect(document.activeElement?.id).toBe('jch-question-1');
  await addDraft(RCT_PROMPT);
  expect(document.activeElement?.id).toBe('jch-question-2');
  await click('Move question 2 up');
  expect(document.activeElement?.id).toBe('jch-question-1');
  expect(kept()).toEqual([RCT_PROMPT, CONCEALMENT_DRAFT]);
  await click('Delete question 1');
  expect(document.activeElement?.id).toBe('jch-question-1');
  await click('Delete question 1');
  expect(document.activeElement?.id).toBe('jch-add-question');
});

it('does not save a blank question', async () => {
  await mount();
  await act(() => document.querySelector<HTMLButtonElement>('#jch-add-question')?.click());
  expect(kept()).toEqual(['']);
  expect(toAppraisal(store.get(), 0)!.discussionQuestions).toEqual([]);
});
