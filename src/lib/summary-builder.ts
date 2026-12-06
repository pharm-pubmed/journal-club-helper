/**
 * The one-page journal club summary (issue #19, SPEC.ja.md §4.5).
 *
 * Two renderings of one document: Markdown for pasting into a slide deck or a
 * wiki, and plain text for an email or a chat window. Both walk the same fixed
 * section order and the same content functions, so they can never drift apart
 * in what they say — only in how it is punctuated.
 *
 * Three rules from the spec drive most of the decisions here:
 *
 *  1. Every section is emitted even when it is empty. The value of the product
 *     is the complete template with the gaps visible: a summary that silently
 *     drops the appraisal table because nothing was answered hides exactly the
 *     part of the appraisal that was skipped.
 *  2. Where no absolute effect could be computed the export says so in words,
 *     and says which of the two reasons applies. "Absolute effect not reported
 *     in the abstract." is the one sentence this module is allowed to assert
 *     about a study — an abstract that stops at a hazard ratio is the failure
 *     mode journal clubs keep repeating — so it is reserved for the case where
 *     a relative effect was actually recorded. An appraisal nobody has filled in
 *     gets "not calculated in this appraisal" instead, which claims nothing
 *     about the paper.
 *  3. The bottom line is copied out verbatim and never generated. Nothing in
 *     this file writes a conclusion, a recommendation or an interpretation
 *     (spec §2, §9).
 *
 * The critical-appraisal rework adds a fourth, which is about what the reader
 * is allowed to carry out of the room: the export must never let one verdict be
 * read as a bigger claim than it is. Internal validity and applicability are
 * kept in separate blocks because a well-run trial can still be about the wrong
 * patient; subtype-specific checks are labelled as additions so nobody reads
 * them as a lighter checklist; funding is recorded as fact with no verdict
 * column, because industry money is not itself a flaw; an Unclear is attributed
 * to the source the reader had rather than to the study; and a non-inferiority
 * result is fenced to the endpoint that was actually tested. The numbers get
 * the same treatment: an NNT read off the proportions of a case-control or
 * cross-sectional study carries the caveat from design-caveats.ts, so it
 * cannot leave the room looking like a risk difference.
 *
 * Pure module: no chrome.*, no DOM. The names and sentences come from the
 * catalogs in src/locales, the same ones the panel reads, so "Randomized
 * controlled trial" has one copy per language (#82).
 */
import { getChecklist, itemsInSection, needsMoreThan } from './checklist-schema';
import { resultCaveat } from './design-caveats';
import type {
  Appraisal,
  Checklist,
  ChecklistGroup,
  ChecklistItem,
  CitationFields,
  EffectMeasures,
  NumbersState,
  SourceScope,
  StudyDesign,
  Verdict,
} from './types';
import { talkMinutesOf } from './types';
import type { Locale } from './i18n';
import { messagesFor, type Messages } from '../locales';
import { localizeCaveat, localizeWarning, localizedNnt } from '../locales/numbers';

export interface SummaryOptions {
  /** Appears in the closing disclaimer; normally `PRODUCT_NAME`. */
  productName: string;
  /** The language of the summary (#82). English when absent. */
  locale?: Locale;
}

/* -------------------------------------------------------------- fixed copy */

/*
 * Every sentence the summary writes lives in the catalogs (`summary` in
 * src/locales), so the summary can be written in the reader's language (#82).
 * Why each one is worded as it is stays here.
 *
 * - absoluteEffectMissing: spec §4.5, the literal sentence. It asserts
 *   something about the *paper*, so it is only used when the appraisal recorded
 *   a relative effect and no absolute one.
 * - absoluteEffectNotCalculated: the other reason the absolute effect can be
 *   missing, nobody worked it out yet. Saying "not reported in the abstract"
 *   there would put words in the paper's mouth.
 * - appraisedFrom: printed before any verdict, because every verdict below has
 *   to be read through it.
 * - unclearIsALimit: the single most important sentence in the rework. An
 *   Unclear that reads as a fault found in the study turns an absence of
 *   reporting into a criticism it has no evidence for.
 * - groupIsAdditional: at the head of every subtype-specific block.
 * - nonInferiorityCaution: a non-inferiority trial demonstrates one thing, on
 *   the outcome it powered and the margin it fixed in advance. Readers stretch
 *   it into "as good as", into "better", and onto a second endpoint with no
 *   events that was never part of the test. It deliberately does not say that
 *   zero events rules non-inferiority out: the effect measure, the margin and
 *   the precision decide that.
 * - applicabilityIsNotValidity, fundingIsNotScored: applicability is a separate
 *   question, and funding is a fact, not a score.
 */

const EMPTY_CELL = '—';

/** Enough to identify the paper; the full list belongs in the reference manager. */
const MAX_AUTHORS_SHOWN = 3;

/** With no question kept (#83), section 7 ships as a template the group fills in live. */
const DISCUSSION_TEMPLATE_LINES = 3;

const PUBMED_URL = 'https://pubmed.ncbi.nlm.nih.gov/';
const DOI_URL = 'https://doi.org/';

/* ------------------------------------------------------------------ helpers */

/** One label/value pair; a null label means the value stands on its own line. */
interface Row {
  label: string | null;
  value: string;
}

interface AppraisalRow {
  /** 1-based position, running across every block; the notes refer to it. */
  position: number;
  question: string;
  verdict: string;
}

/** One `###` block of the critical-appraisal section: prose, then a table. */
interface AppraisalBlock {
  title: string;
  /** Sentences printed between the heading and the table. */
  lead: string[];
  rows: AppraisalRow[];
}

interface AppraisalModel {
  sourceLines: string[];
  blocks: AppraisalBlock[];
  funding: Row[];
  /** "Item 3: ..." lines, split because a No and an Unclear are different claims. */
  noNotes: string[];
  unclearNotes: string[];
  /** The positions behind those lines, for the presenter outline (#83). */
  noPositions: number[];
  unclearPositions: number[];
}

type LinkRenderer = (text: string, url: string) => string;

const markdownLink: LinkRenderer = (text, url) => `[${text}](${url})`;
const plainLink: LinkRenderer = (text, url) => `${text} (${url})`;

/** Collapses the line breaks a textarea allows, so a value can sit in one cell. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function cell(text: string): string {
  return oneLine(text) === '' ? EMPTY_CELL : oneLine(text);
}

/**
 * A pipe typed into a PICO field or a note would otherwise be read as a cell
 * border and shift every later column of that row.
 */
function escapePipes(text: string): string {
  return text.replace(/\|/g, '\\|');
}

/** `0.264` -> `26.4%`. One decimal: an abstract never supports more. */
function formatPercent(rate: number): string {
  return `${formatFixed(rate * 100)}%`;
}

/** Keeps `-0.0` out of the output when a bound sits exactly on no effect. */
function formatFixed(value: number): string {
  return (value === 0 ? 0 : value).toFixed(1);
}

/** Warnings and notes arrive unpunctuated; an export reads as prose. */
function endWithPeriod(text: string, m: Messages): string {
  return m.summary.endSentence(text);
}

/** A citation keeps the bibliographic punctuation in every language. */
function joinCitation(parts: readonly string[]): string {
  return parts.map((part) => (/[.!?]$/.test(part) ? part : `${part}.`)).join(' ');
}

/* ------------------------------------------------------------------ content */

function title(a: Appraisal, m: Messages): string {
  return oneLine(a.citation.title) === '' ? m.summary.untitled : oneLine(a.citation.title);
}

function formatAuthors(authors: readonly string[], m: Messages): string {
  const names = authors.map(oneLine).filter((name) => name !== '');
  if (names.length === 0) return '';
  const shown = names.slice(0, MAX_AUTHORS_SHOWN);
  if (names.length > MAX_AUTHORS_SHOWN) shown.push(m.summary.etAl);
  return shown.join(', ');
}

function doiUrl(doi: string): string {
  return doi.startsWith('http') ? doi : `${DOI_URL}${doi}`;
}

/** Section 1: everything needed to find the paper again, in one line. */
function citationLine(
  citation: CitationFields,
  pmid: string,
  link: LinkRenderer,
  m: Messages,
): string {
  const parts: string[] = [];
  const authors = formatAuthors(citation.authors, m);
  if (authors !== '') parts.push(authors);
  if (oneLine(citation.journal) !== '') parts.push(oneLine(citation.journal));
  if (oneLine(citation.year) !== '') parts.push(oneLine(citation.year));
  if (oneLine(pmid) !== '') {
    const id = oneLine(pmid);
    parts.push(`PMID ${link(id, `${PUBMED_URL}${id}/`)}`);
  }
  const doi = oneLine(citation.doi ?? '');
  if (doi !== '') parts.push(`DOI ${link(doi, doiUrl(doi))}`);
  return parts.length === 0 ? m.summary.noCitation : joinCitation(parts);
}

/** Section 2. */
function picoRows(a: Appraisal, m: Messages): Row[] {
  const labels = m.labels.pico;
  return [
    { label: labels.P, value: a.pico.p },
    { label: labels.I, value: a.pico.i },
    { label: labels.C, value: a.pico.c },
    { label: labels.O, value: a.pico.o },
  ];
}

/** What the rest of the export is appraised as: the user's choice wins. */
export function effectiveDesign(a: Appraisal): StudyDesign {
  return a.designOverride ?? a.designDetected?.design ?? 'unclear';
}

/**
 * The subtype decides whether a whole extra block of checks appears, so where it
 * came from matters. An explicit `subtypeOverride` is the user saying "this is a
 * non-inferiority trial" and wins outright. Failing that, a manual *design*
 * override carries no subtype at all: the user picked a design, not a shape of
 * trial, and reading "non-inferiority" back out of a stale detection would
 * switch those checks on in their name.
 */
function effectiveSubtype(a: Appraisal): string | null {
  const chosen = oneLine(a.subtypeOverride ?? '');
  if (chosen !== '') return chosen;
  if (a.designOverride !== null) return null;
  return a.designDetected?.subtype ?? null;
}

/** The checklist the export, and the discussion drafts (#83), are built on. */
export function checklistFor(a: Appraisal, locale: Locale): Checklist {
  return getChecklist(effectiveDesign(a), effectiveSubtype(a), locale);
}

/**
 * Section 3, first line. The subtype no longer rides along in a parenthesis:
 * "Randomized controlled trial (non-inferiority)" reads as a kind of trial you
 * can skim past, where a line of its own is a design decision the reader has to
 * account for.
 */
function designHeadline(a: Appraisal, m: Messages): string {
  // The option wording is used for an override, because "Not detected" is a
  // statement about the classifier and reads wrong next to a design the user
  // chose by hand.
  if (a.designOverride !== null) {
    return a.designOverride === 'unclear'
      ? m.labels.designUnclearOption
      : m.labels.design[a.designOverride];
  }
  return m.labels.design[effectiveDesign(a)];
}

/**
 * Section 3, second line: the subtype, standing on its own.
 *
 * A subtype the user typed in is marked as such, because it is what turned the
 * subtype-specific checks on and the reader is entitled to know the classifier
 * did not find it. The mark is dropped when the design was overridden too —
 * the detection line already says the whole block was set by hand.
 */
function subtypeLine(a: Appraisal, m: Messages): string | null {
  const subtype = effectiveSubtype(a);
  if (subtype === null) return null;
  const label = m.labels.subtypeLine[subtype] ?? subtype;
  const chosen = oneLine(a.subtypeOverride ?? '') !== '' && a.designOverride === null;
  return chosen ? m.summary.subtypeSetManually(label) : label;
}

/** Section 3, last line: where the design came from, and on what evidence. */
function detectionLine(a: Appraisal, m: Messages): string {
  if (a.designOverride !== null) return m.summary.setManually;
  const detected = a.designDetected;
  if (detected === null) return m.summary.notDetected;

  const source = m.labels.confidence[detected.confidence];
  if (detected.evidence.length === 0) return m.summary.detected(source, null);
  const evidence = detected.evidence
    .map((item) => m.summary.evidenceItem(item.value, m.labels.evidenceKind[item.kind]))
    .join(m.summary.evidenceJoin);
  return m.summary.detected(source, evidence);
}

/** The relative effect as the user typed it, so the reader can check our maths. */
function relativeEffectLine(numbers: NumbersState | null, m: Messages): string | null {
  if (numbers === null || numbers.mode !== 'ratio') return null;
  const ratio = numbers.inputs.ratio;
  const estimate = oneLine(ratio.estimate);
  if (estimate === '') return null;
  const low = oneLine(ratio.ciLow);
  const high = oneLine(ratio.ciHigh);
  return m.summary.relativeEffect(
    ratio.measure,
    estimate,
    low !== '' && high !== '' ? `${low}–${high}` : null,
  );
}

function riskDifferenceRow(result: EffectMeasures, m: Messages): Row {
  // ARR is cer − eer, so a harmful result is a negative ARR. It is reported as a
  // positive risk *increase* instead, and its interval is flipped to match, so
  // the sign of the number always agrees with the label next to it.
  const harm = result.direction === 'harm';
  const sign = harm ? -1 : 1;
  const label = harm ? m.summary.ari : m.summary.arr;
  const point = m.summary.percentagePoints(formatFixed(result.arr * sign * 100));

  const ci = result.ci;
  if (ci === null) return { label, value: point };
  const bounds = [ci.arrLow * sign * 100, ci.arrHigh * sign * 100];
  const low = Math.min(...bounds);
  const high = Math.max(...bounds);
  return { label, value: m.summary.withCi(point, formatFixed(low), formatFixed(high)) };
}

function relativeChangeRow(result: EffectMeasures, m: Messages): Row {
  const harm = result.direction === 'harm';
  const label = harm ? m.summary.rri : m.summary.rrr;
  if (!Number.isFinite(result.rrr)) {
    return { label, value: m.summary.notCalculable };
  }
  return { label, value: formatPercent(Math.abs(result.rrr)) };
}

/** Section 4. */
function keyResultRows(numbers: NumbersState | null, m: Messages): Row[] {
  const rows: Row[] = [];

  const relative = relativeEffectLine(numbers, m);
  if (relative !== null) rows.push({ label: m.summary.reportedRelativeEffect, value: relative });

  const result = numbers?.result ?? null;
  if (result === null) {
    // A relative effect was recorded but no absolute one, so the abstract really
    // did stop at a ratio. Without one, nothing is known about what the abstract
    // reports — only that this appraisal has not got there yet.
    rows.push({
      label: null,
      value:
        relative === null ? m.summary.absoluteEffectNotCalculated : m.summary.absoluteEffectMissing,
    });
    return rows;
  }

  const assumed = numbers !== null && numbers.mode === 'ratio';
  rows.push({
    label: assumed ? m.summary.cerAssumed : m.summary.cer,
    value: formatPercent(result.cer),
  });
  rows.push({ label: m.summary.eer, value: formatPercent(result.eer) });
  rows.push(riskDifferenceRow(result, m));
  rows.push(relativeChangeRow(result, m));
  rows.push({ label: null, value: localizedNnt(result, m) });
  return rows;
}

/**
 * The design caveat leads the notes, and only when there is a result for it to
 * qualify. It is read from the design in force at export time rather than
 * stored with the result, so overriding the design afterwards still reaches
 * the export.
 */
function numberNotes(a: Appraisal, m: Messages): string[] {
  const numbers = a.numbers;
  const caveat =
    numbers === null || numbers.result === null
      ? null
      : resultCaveat(effectiveDesign(a), numbers.mode);
  // Stored in English (NumbersState.warnings), so put into the summary's language here.
  return [
    ...(caveat === null ? [] : [localizeCaveat(caveat, m)]),
    ...(numbers?.warnings ?? []).map((warning) => localizeWarning(oneLine(warning), m)),
  ]
    .map(oneLine)
    .filter((warning) => warning !== '')
    .map((warning) => endWithPeriod(warning, m));
}

/* ------------------------------------------------------ critical appraisal */

/**
 * The verdict cell. A per-item source only shows when it actually departs from
 * the appraisal's default, so the column stays quiet until it has something to
 * say: an item recorded against the same source as everything else is not an
 * override and printing it would bury the ones that are.
 */
function verdictCell(verdict: Verdict | null, override: SourceScope | null, m: Messages): string {
  const label = verdict === null ? EMPTY_CELL : m.labels.verdict[verdict];
  if (override === null) return label;
  return m.summary.withSource(label, m.labels.sourceScope[override]);
}

/**
 * True for the block of checks a non-inferiority design switches on. The group's
 * declared subtypes are the reliable signal — `applicableGroups` matches on the
 * same field — with the id as a second chance in case a group is ever keyed
 * differently.
 */
export function isNonInferiorityGroup(group: ChecklistGroup): boolean {
  return group.subtypes.includes('non-inferiority') || group.id.includes('non-inferiority');
}

/**
 * `group.note` is deliberately not printed. It is written for the panel, where
 * the general items sit in one list; the export splits applicability out into
 * its own block, so a note counting "the nine general items" would contradict
 * the eight numbered above it. `GROUP_IS_ADDITIONAL` makes the same promise in
 * terms of what the export actually shows, and makes it for every group rather
 * than only for the ones whose JSON happens to say so.
 */
function groupLead(group: ChecklistGroup, m: Messages): string[] {
  const lead = [m.summary.groupIsAdditional];
  if (isNonInferiorityGroup(group)) lead.push(m.summary.nonInferiorityCaution);
  return lead;
}

/** Facts from `checklist.info`, filled in from `appraisal.info`, never scored. */
function fundingRows(checklist: Checklist, a: Appraisal, m: Messages): Row[] {
  const fields = checklist.info?.fields ?? [];
  // No panel at all still gets a line: a missing block would read as "nothing to
  // declare", which is the one thing an absent answer must never say.
  if (fields.length === 0) return [{ label: null, value: m.summary.notRecorded }];
  return fields.map((field) => {
    const recorded = oneLine(a.info[field.id] ?? '');
    return { label: field.label, value: recorded === '' ? m.summary.notRecorded : recorded };
  });
}

/**
 * Section 5: the checklist for the effective design, answered or not, split
 * into internal validity, then any subtype-specific blocks, then applicability.
 * Positions run continuously across all three so a note can say "Item 9" and
 * mean exactly one row.
 */
function appraisalModel(a: Appraisal, m: Messages, locale: Locale): AppraisalModel {
  const checklist = checklistFor(a, locale);
  const answers = a.validity[checklist.id] ?? {};
  const blocks: AppraisalBlock[] = [];
  const noNotes: string[] = [];
  const unclearNotes: string[] = [];
  const noPositions: number[] = [];
  const unclearPositions: number[] = [];
  let position = 0;

  const addBlock = (title_: string, lead: string[], items: readonly ChecklistItem[]): void => {
    const rows: AppraisalRow[] = [];
    for (const item of items) {
      position += 1;
      const answer = answers[item.id];
      const verdict: Verdict | null = answer?.verdict ?? null;
      const source = answer?.source ?? null;
      const override = source !== null && source !== a.sourceScope ? source : null;
      rows.push({
        position,
        question: item.question,
        verdict: verdictCell(verdict, override, m),
      });

      // Only No and Unclear reach the notes: those are the items the group is
      // there to argue about. An unanswered item is a gap, not a finding, so its
      // note stays in the panel.
      if (verdict !== 'no' && verdict !== 'unclear') continue;
      const pieces: string[] = [];
      const note = oneLine(answer?.note ?? '');
      if (note !== '') pieces.push(endWithPeriod(note, m));
      // An Unclear on a question this source was never going to answer is not a
      // judgement at all, so the export names the document that would settle it.
      if (verdict === 'unclear' && needsMoreThan(item, source ?? a.sourceScope)) {
        pieces.push(m.labels.evidenceNeed[item.needs]);
      }
      if (pieces.length === 0) pieces.push(m.summary.noNote);
      const line = m.summary.item(position, m.summary.joinSentences(pieces));
      (verdict === 'no' ? noNotes : unclearNotes).push(line);
      (verdict === 'no' ? noPositions : unclearPositions).push(position);
    }
    blocks.push({ title: title_, lead, rows });
  };

  addBlock(
    m.labels.section['internal-validity'],
    [],
    itemsInSection(checklist, 'internal-validity'),
  );
  // `getChecklist` has already dropped the groups that do not apply to this
  // subtype, so whatever survives here belongs in the export.
  for (const group of checklist.groups ?? []) {
    addBlock(group.title, groupLead(group, m), group.items);
  }
  addBlock(
    m.labels.section.applicability,
    [m.summary.applicabilityIsNotValidity],
    itemsInSection(checklist, 'applicability'),
  );

  return {
    sourceLines: [
      m.summary.appraisedFrom(m.labels.sourceScope[a.sourceScope]),
      m.summary.unclearIsALimit,
    ],
    blocks,
    funding: fundingRows(checklist, a, m),
    noNotes: noNotes.length === 0 ? [m.summary.nothingFlagged] : noNotes,
    unclearNotes: unclearNotes.length === 0 ? [m.summary.nothingFlagged] : unclearNotes,
    noPositions,
    unclearPositions,
  };
}

function keptQuestions(a: Appraisal): string[] {
  return a.discussionQuestions.map(oneLine).filter((question) => question !== '');
}

/** Section 7: the questions, or three blank lines to write them on. */
function discussionLines(a: Appraisal): string[] {
  const questions = keptQuestions(a);
  if (questions.length === 0) {
    return Array.from({ length: DISCUSSION_TEMPLATE_LINES }, (_, index) => `${index + 1}.`);
  }
  return questions.map((question, index) => `${index + 1}. ${question}`);
}

/* ------------------------------------------------------- presenter outline */

/**
 * Each part's share of the talk, in percent, in the summary's own order (#83).
 * Every share is a multiple of 5, so at 5, 10, 15 or 20 minutes each part is a
 * whole number of 15-second steps and nothing has to be rounded.
 */
const OUTLINE_SHARES = [15, 10, 20, 25, 10, 20] as const;

interface OutlineRow {
  time: string;
  section: string;
  pointer: string;
}

/** `95` -> `1:35`. */
function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Start and end of each part. Seconds are apportioned from the shares and the
 * last part takes whatever is left, so the parts always add up to the talk even
 * if a share stops dividing evenly.
 */
export function outlineTimes(minutes: number): { start: number; end: number }[] {
  const total = minutes * 60;
  const times: { start: number; end: number }[] = [];
  let start = 0;
  OUTLINE_SHARES.forEach((share, index) => {
    const end =
      index === OUTLINE_SHARES.length - 1 ? total : start + Math.round((total * share) / 100);
    times.push({ start, end });
    start = end;
  });
  return times;
}

/**
 * The outline only points at the summary: a heading, and what under it to
 * speak to. It writes no sentence about the study that the sections above do
 * not already carry.
 */
function outlineRows(
  a: Appraisal,
  minutes: number,
  model: AppraisalModel,
  m: Messages,
): OutlineRow[] {
  const t = m.summary;
  const result = a.numbers?.result ?? null;
  const subtype = subtypeLine(a, m);
  // A number is never shown without the notes the summary puts beside it.
  const results =
    result === null
      ? t.outlineResults
      : numberNotes(a, m).length > 0
        ? t.outlineResultsNoted(localizedNnt(result, m))
        : localizedNnt(result, m);
  const parts: [string, string][] = [
    [t.picoHeading, t.outlinePico(Object.values(a.pico).some((v) => v.trim() !== ''))],
    [
      t.designHeading,
      subtype === null
        ? designHeadline(a, m)
        : `${designHeadline(a, m)}${t.evidenceJoin}${subtype}`,
    ],
    [t.resultsHeading, results],
    [t.appraisalHeading, t.outlineAppraisal(model.noPositions, model.unclearPositions)],
    [t.bottomLineHeading, t.outlineBottomLine(a.bottomLine.trim() !== '')],
    [t.discussionHeading, t.outlineDiscussion(keptQuestions(a).length)],
  ];
  return outlineTimes(minutes).map(({ start, end }, index) => ({
    time: `${clock(start)}–${clock(end)}`,
    section: parts[index]![0],
    pointer: parts[index]![1],
  }));
}

/** Section 8, always last. */
function disclaimer(opts: SummaryOptions, m: Messages): string {
  return m.summary.disclaimer(opts.productName);
}

/* ----------------------------------------------------------------- Markdown */

function markdownTable(headers: readonly string[], rows: readonly string[][]): string[] {
  const lines = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`];
  for (const row of rows) {
    lines.push(`| ${row.map((value) => escapePipes(cell(value))).join(' | ')} |`);
  }
  return lines;
}

function markdownRows(rows: readonly Row[], m: Messages): string[] {
  return rows.map((row) =>
    row.label === null ? `- ${row.value}` : `- ${m.summary.labelled(row.label, row.value)}`,
  );
}

function markdownBullets(lines: readonly string[]): string[] {
  return lines.map((line) => `- ${line}`);
}

/** The `## Critical appraisal` section, heading to last note. */
function markdownAppraisal(model: AppraisalModel, m: Messages): string[][] {
  const blocks: string[][] = [[`## ${m.summary.appraisalHeading}`]];
  // One paragraph per sentence: a soft break inside a paragraph is not a line
  // break in Markdown, and these two must not run together.
  for (const line of model.sourceLines) blocks.push([line]);

  for (const block of model.blocks) {
    blocks.push([`### ${block.title}`]);
    for (const line of block.lead) blocks.push([line]);
    blocks.push(
      block.rows.length === 0
        ? [m.summary.noItems]
        : markdownTable(
            m.summary.appraisalColumns,
            block.rows.map((row) => [String(row.position), row.question, row.verdict]),
          ),
    );
  }

  blocks.push([`### ${m.summary.fundingHeading}`]);
  blocks.push([m.summary.fundingIsNotScored]);
  blocks.push(markdownRows(model.funding, m));

  blocks.push([`### ${m.summary.notesHeading}`]);
  blocks.push([m.summary.notesNoHeading]);
  blocks.push(markdownBullets(model.noNotes));
  blocks.push([m.summary.notesUnclearHeading]);
  blocks.push(markdownBullets(model.unclearNotes));
  return blocks;
}

/**
 * Markdown export: the eight sections of spec §4.5 in order, blank ones
 * included, disclaimer last.
 */
export function buildSummaryMarkdown(a: Appraisal, opts: SummaryOptions): string {
  const locale = opts.locale ?? 'en';
  const m = messagesFor(locale);
  const subtype = subtypeLine(a, m);
  const blocks: string[][] = [
    [`# ${title(a, m)}`],
    [citationLine(a.citation, a.pmid, markdownLink, m)],

    [`## ${m.summary.picoHeading}`],
    markdownTable(
      m.summary.picoColumns,
      picoRows(a, m).map((row) => [row.label ?? '', row.value]),
    ),

    [`## ${m.summary.designHeading}`],
    [`**${designHeadline(a, m)}**`],
    ...(subtype === null ? [] : [[subtype]]),
    [detectionLine(a, m)],

    [`## ${m.summary.resultsHeading}`],
    markdownRows(keyResultRows(a.numbers, m), m),
  ];

  const notes = numberNotes(a, m);
  if (notes.length > 0) {
    blocks.push([m.summary.numberNotesHeading]);
    blocks.push(markdownBullets(notes));
  }

  const model = appraisalModel(a, m, locale);
  blocks.push(...markdownAppraisal(model, m));

  blocks.push([`## ${m.summary.bottomLineHeading}`]);
  // Verbatim, or nothing at all: the blank space is the prompt to write one.
  blocks.push(a.bottomLine.trim() === '' ? [] : [a.bottomLine.trim()]);

  blocks.push([`## ${m.summary.discussionHeading}`]);
  blocks.push(discussionLines(a));

  const minutes = talkMinutesOf(a.talkMinutes);
  if (minutes > 0) {
    blocks.push([`## ${m.summary.outlineHeading(minutes)}`]);
    blocks.push([m.summary.outlineLead]);
    blocks.push(
      markdownTable(
        m.summary.outlineColumns,
        outlineRows(a, minutes, model, m).map((row) => [row.time, row.section, row.pointer]),
      ),
    );
  }

  blocks.push([disclaimer(opts, m)]);

  return `${blocks
    .map((block) => block.join('\n'))
    .filter((block) => block !== '')
    .join('\n\n')}\n`;
}

/* --------------------------------------------------------------- plain text */

const INDENT = '  ';

function indent(lines: readonly string[], depth = 1): string[] {
  return lines.map((line) => (line === '' ? '' : `${INDENT.repeat(depth)}${line}`));
}

/** Columns a string takes in a monospaced font: full-width characters take two. */
function displayWidth(text: string): number {
  let width = 0;
  for (const char of text)
    width +=
      /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(
        char,
      )
        ? 2
        : 1;
  return width;
}

/** `Label:` columns padded to line up, values that stand alone left as they are. */
function alignedRows(rows: readonly Row[], m: Messages): string[] {
  let width = 0;
  for (const row of rows) {
    if (row.label !== null) width = Math.max(width, displayWidth(row.label) + 1);
  }
  return rows.map((row) => {
    if (row.label === null) return row.value;
    const label = `${row.label}${m.summary.labelColon}`;
    return `${label}${' '.repeat(width + 1 - displayWidth(label))}${row.value}`;
  });
}

function textSection(heading: string, lines: readonly string[]): string[] {
  return [heading, ...indent(lines)];
}

/** The plain-text twin of `markdownAppraisal`: same content, no syntax. */
function textAppraisal(model: AppraisalModel, m: Messages): string[] {
  const lines: string[] = [...model.sourceLines, ''];

  // Numbered questions line up under each other whatever the item count, and the
  // verdict lines up under the question text rather than under its number.
  const width = String(
    model.blocks.reduce((last, block) => block.rows.at(-1)?.position ?? last, 0),
  ).length;

  for (const block of model.blocks) {
    lines.push(block.title);
    const body: string[] = [...block.lead];
    if (block.rows.length === 0) body.push(m.summary.noItems);
    for (const row of block.rows) {
      const number = `${String(row.position).padStart(width)}. `;
      body.push(`${number}${oneLine(row.question)}`);
      body.push(`${' '.repeat(number.length)}${m.summary.verdictLine(row.verdict)}`);
    }
    lines.push(...indent(body), '');
  }

  lines.push(m.summary.fundingHeading);
  lines.push(...indent([m.summary.fundingIsNotScored, ...alignedRows(model.funding, m)]), '');

  lines.push(m.summary.notesHeading);
  lines.push(
    ...indent([
      m.summary.notesNoHeading,
      ...indent(model.noNotes),
      m.summary.notesUnclearHeading,
      ...indent(model.unclearNotes),
    ]),
  );
  return lines;
}

/**
 * Plain-text export: identical content and order to the Markdown one, with no
 * Markdown syntax anywhere — indentation and `Label: value` lines instead of
 * headings, tables and emphasis, for an email or a chat window that would show
 * the punctuation raw.
 */
export function buildSummaryText(a: Appraisal, opts: SummaryOptions): string {
  const locale = opts.locale ?? 'en';
  const m = messagesFor(locale);
  const t = m.summary;
  const lines: string[] = [title(a, m), citationLine(a.citation, a.pmid, plainLink, m), ''];

  lines.push(
    ...textSection(
      t.textHeading(t.picoHeading),
      alignedRows(
        picoRows(a, m).map((row) => ({ label: row.label, value: cell(row.value) })),
        m,
      ),
    ),
  );
  lines.push('');

  const subtype = subtypeLine(a, m);
  lines.push(
    ...textSection(t.textHeading(t.designHeading), [
      designHeadline(a, m),
      ...(subtype === null ? [] : [subtype]),
      detectionLine(a, m),
    ]),
  );
  lines.push('');

  const keyResults = alignedRows(keyResultRows(a.numbers, m), m);
  const notes = numberNotes(a, m);
  if (notes.length > 0) keyResults.push(t.numberNotesHeading, ...indent(notes));
  lines.push(...textSection(t.textHeading(t.resultsHeading), keyResults));
  lines.push('');

  const model = appraisalModel(a, m, locale);
  lines.push(...textSection(t.textHeading(t.appraisalHeading), textAppraisal(model, m)));
  lines.push('');

  const bottomLine = a.bottomLine.trim();
  lines.push(
    ...textSection(
      t.textHeading(t.bottomLineHeading),
      bottomLine === '' ? [] : bottomLine.split('\n'),
    ),
  );
  lines.push('');

  lines.push(...textSection(t.textHeading(t.discussionHeading), discussionLines(a)));
  lines.push('');

  const minutes = talkMinutesOf(a.talkMinutes);
  if (minutes > 0) {
    const rows = outlineRows(a, minutes, model, m);
    const width = Math.max(...rows.map((row) => row.time.length));
    lines.push(
      ...textSection(t.textHeading(t.outlineHeading(minutes)), [
        t.outlineLead,
        ...rows.map((row) => `${row.time.padEnd(width)}  ${t.labelled(row.section, row.pointer)}`),
      ]),
    );
    lines.push('');
  }

  lines.push(disclaimer(opts, m));
  return `${lines.join('\n')}\n`;
}
