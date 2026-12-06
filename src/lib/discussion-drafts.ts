/**
 * Discussion-question drafts, built from the appraisal itself (#83). No AI.
 *
 * Two kinds, in this order:
 *
 *  1. One per checklist item the reader answered No or Unclear, in the order
 *     the summary numbers them. It names the item and the reader's verdict,
 *     quotes the reader's note when there is one, and asks what the group should
 *     argue about: for a No, how far it could move the result; for an Unclear,
 *     what would settle it.
 *  2. One question every study of the design raises (confounding for a cohort,
 *     control selection for a case-control study, heterogeneity for a
 *     meta-analysis), plus the margin for a non-inferiority trial.
 *
 * A draft restates what the reader already judged, or asks a question; it never
 * says what the answer is. It is a suggestion in the Export tab and reaches the
 * summary only once the reader keeps it, edited or not.
 *
 * Pure module: no chrome.*, no DOM.
 */
import { itemsInSection } from './checklist-schema';
import type { Locale } from './i18n';
import { checklistFor, effectiveDesign, isNonInferiorityGroup } from './summary-builder';
import type { Appraisal, ChecklistItem } from './types';
import { messagesFor } from '../locales';

export interface DraftQuestion {
  /** Stable within one appraisal: `item:<item id>` or `design:<design>`. */
  id: string;
  text: string;
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function draftQuestions(a: Appraisal, locale: Locale): DraftQuestion[] {
  const m = messagesFor(locale);
  const checklist = checklistFor(a, locale);
  const answers = a.validity[checklist.id] ?? {};

  // The summary's order, so a draft and the item it came from sit in the same place.
  const items: ChecklistItem[] = [
    ...itemsInSection(checklist, 'internal-validity'),
    ...(checklist.groups ?? []).flatMap((group) => group.items),
    ...itemsInSection(checklist, 'applicability'),
  ];

  const drafts: DraftQuestion[] = [];
  for (const item of items) {
    const answer = answers[item.id];
    const verdict = answer?.verdict ?? null;
    if (verdict !== 'no' && verdict !== 'unclear') continue;
    // The draft goes on after the quote, so a full stop closing the note would
    // stop it twice: `2022.". What` or `確認する。）。`. A question mark stays.
    // An ellipsis is left alone.
    const note = oneLine(answer?.note ?? '').replace(/(?<![.。．])[.。．]$/, '');
    drafts.push({
      id: `item:${item.id}`,
      text: m.discussion.fromItem(
        verdict,
        m.labels.concept(item.concept),
        note === '' ? null : note,
        item.section === 'applicability',
      ),
    });
  }

  const design = effectiveDesign(a);
  drafts.push({ id: `design:${design}`, text: m.discussion.prompts[design] });
  // A margin item the reader already flagged has its own draft above.
  const marginFlagged = drafts.some((draft) => draft.id === 'item:rct-ni-margin');
  if ((checklist.groups ?? []).some(isNonInferiorityGroup) && !marginFlagged) {
    drafts.push({ id: 'design:non-inferiority', text: m.discussion.nonInferiority });
  }
  return drafts;
}
