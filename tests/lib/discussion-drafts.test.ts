/**
 * Discussion-question drafts (#83): built from the reader's own verdicts and
 * the study design, in both languages, and never a conclusion.
 */
import { describe, expect, it } from 'vitest';

import { draftQuestions } from '../../src/lib/discussion-drafts';
import type { Appraisal, ItemAnswer, StudyDesign } from '../../src/lib/types';
import { STUDY_DESIGNS } from '../../src/lib/types';

function appraisal(patch: Partial<Appraisal> = {}): Appraisal {
  return {
    schemaVersion: 2,
    pmid: '1',
    createdAt: 0,
    updatedAt: 0,
    citation: { title: '', authors: [], journal: '', year: '', doi: null },
    designDetected: { design: 'rct', subtype: null, confidence: 'high', evidence: [] },
    designOverride: null,
    subtypeOverride: null,
    pico: { p: '', i: '', c: '', o: '' },
    numbers: null,
    validity: {},
    sourceScope: 'abstract',
    info: {},
    bottomLine: '',
    discussionQuestions: [],
    ...patch,
  };
}

const answer = (verdict: ItemAnswer['verdict'], note = ''): ItemAnswer => ({
  verdict,
  note,
  source: null,
});

/** Applicability first in the record, to show the drafts follow the checklist's order instead. */
const RCT_ANSWERS = {
  rct: {
    'rct-applicability': answer('unclear'),
    'rct-outcome-measurement': answer('no', '  Open label,\n assessors not blinded  '),
    'rct-allocation-concealment': answer('unclear', 'Not described'),
    'rct-randomisation-sequence': answer('yes', 'Computer generated'),
    'rct-baseline-balance': answer(null, 'Check table 1'),
  },
};

describe('draftQuestions', () => {
  it('drafts one question per No or Unclear item, in checklist order, then the design prompt', () => {
    const drafts = draftQuestions(appraisal({ validity: RCT_ANSWERS }), 'en');
    expect(drafts.map((d) => d.id)).toEqual([
      'item:rct-allocation-concealment',
      'item:rct-outcome-measurement',
      'item:rct-applicability',
      'design:rct',
    ]);
    expect(drafts[0]!.text).toBe(
      'Allocation concealment was judged Unclear, with the note "Not described". What would settle it, and would our reading change if it turned out to be a problem?',
    );
    expect(drafts[1]!.text).toBe(
      'Outcome measurement was judged No, with the note "Open label, assessors not blinded". How much does this limit what we can take from the result?',
    );
    expect(drafts[2]!.text).toBe(
      'Applicability was judged Unclear. What would we need to know to decide whether the result applies to our own patients?',
    );
    expect(drafts[3]!.text).toBe(
      'Is the comparator the care our own patients would otherwise receive?',
    );
  });

  it('writes the same drafts in Japanese', () => {
    const drafts = draftQuestions(appraisal({ validity: RCT_ANSWERS }), 'ja');
    expect(drafts.map((d) => d.id)).toEqual(
      draftQuestions(appraisal({ validity: RCT_ANSWERS }), 'en').map((d) => d.id),
    );
    expect(drafts[1]!.text).toContain(
      'は「いいえ」と判定しました（メモ：Open label, assessors not blinded）。',
    );
    expect(drafts[0]!.text).toContain('は「不明」と判定しました（メモ：Not described）。');
    expect(drafts[3]!.text).toBe('比較対照は、自分たちの患者がふだん受けている治療と同じですか？');
  });

  it('drops the full stop that closes a note, and keeps a question mark', () => {
    const answers = {
      rct: {
        'rct-allocation-concealment': answer('unclear', 'Registered on 4 March 2022.'),
        'rct-outcome-measurement': answer('no', 'Blinded?'),
        'rct-missing-outcome-data': answer('no', '本文で確認する。'),
      },
    };
    const en = draftQuestions(appraisal({ validity: answers }), 'en').map((d) => d.text);
    expect(en[0]).toContain('"Registered on 4 March 2022". What would');
    expect(en[2]).toContain('"Blinded?". How much');
    const ja = draftQuestions(appraisal({ validity: answers }), 'ja').map((d) => d.text);
    expect(ja[1]).toContain('（メモ：本文で確認する）。');
  });

  it('keeps an ellipsis that closes a note', () => {
    const answers = {
      rct: { 'rct-allocation-concealment': answer('unclear', 'Sealed envelopes...') },
    };
    const [draft] = draftQuestions(appraisal({ validity: answers }), 'en');
    expect(draft!.text).toContain('"Sealed envelopes...". What would');
  });

  it('asks about the margin once when the reader already flagged the margin item', () => {
    const a = appraisal({
      subtypeOverride: 'non-inferiority',
      validity: { rct: { 'rct-ni-margin': answer('no', 'Margin not justified') } },
    });
    expect(draftQuestions(a, 'en').map((d) => d.id)).toEqual(['item:rct-ni-margin', 'design:rct']);
  });

  it('skips Yes and unanswered items, whatever their notes say', () => {
    const texts = draftQuestions(appraisal({ validity: RCT_ANSWERS }), 'en').map((d) => d.text);
    expect(texts.join(' ')).not.toContain('Computer generated');
    expect(texts.join(' ')).not.toContain('Check table 1');
  });

  it('ignores answers kept for a checklist that is no longer in force', () => {
    const drafts = draftQuestions(
      appraisal({ validity: RCT_ANSWERS, designOverride: 'cohort' }),
      'en',
    );
    expect(drafts.map((d) => d.id)).toEqual(['design:cohort']);
  });

  it('adds the margin question when the non-inferiority checks apply', () => {
    const detected = appraisal({
      designDetected: {
        design: 'rct',
        subtype: 'non-inferiority',
        confidence: 'high',
        evidence: [],
      },
    });
    expect(draftQuestions(detected, 'en').map((d) => d.id)).toEqual([
      'design:rct',
      'design:non-inferiority',
    ]);
    // Set by hand, too.
    const chosen = appraisal({ subtypeOverride: 'non-inferiority' });
    expect(draftQuestions(chosen, 'ja').at(-1)!.text).toContain('非劣性マージン');
  });

  it.each(STUDY_DESIGNS.map((design) => [design]))(
    'has a design prompt for %s in both languages',
    (design: StudyDesign) => {
      const a = appraisal({ designOverride: design });
      const en = draftQuestions(a, 'en').at(-1)!;
      const ja = draftQuestions(a, 'ja').at(-1)!;
      expect(en.id).toBe(`design:${design}`);
      expect(en.text).toMatch(/\?$/);
      expect(ja.text).toMatch(/？$/);
    },
  );

  it('gives the design prompt for a non-randomized trial, which shares the RCT checklist', () => {
    const drafts = draftQuestions(appraisal({ designOverride: 'non-randomized-trial' }), 'en');
    expect(drafts.at(-1)!.text).toContain('Without randomization');
  });

  it('only asks: every draft ends in a question mark', () => {
    for (const locale of ['en', 'ja'] as const) {
      for (const draft of draftQuestions(appraisal({ validity: RCT_ANSWERS }), locale)) {
        expect(draft.text).toMatch(locale === 'en' ? /\?$/ : /？$/);
      }
    }
  });
});
