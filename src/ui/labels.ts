/**
 * English names still used outside the panel: the e2e tests read the design
 * labels, and the summary tests the product name and the disclaimer. The text
 * itself lives in the catalogs (`src/locales`, #82).
 */
import type { SourceScope, StudyDesign } from '../lib/types';
import type { Messages } from '../locales';
import { en } from '../locales/en';

export const DESIGN_LABELS = en.labels.design;

export const SOURCE_SCOPE_ORDER: readonly SourceScope[] = [
  'abstract',
  'full-text',
  'supplement',
  'protocol',
  'registry',
  'other',
] as const;

/** "Randomized controlled trial (parallel)" */
export function designLabel(design: StudyDesign, subtype: string | null, m: Messages): string {
  const base = m.labels.design[design];
  if (!subtype) return base;
  return m.labels.designWithSubtype(base, m.labels.subtype[subtype] ?? subtype);
}

/** A subtype nobody wrote a line for still has to read as a line, not vanish. */
export function subtypeLine(subtype: string, m: Messages): string {
  return m.labels.subtypeLine[subtype] ?? m.labels.subtypeLineFallback(subtype);
}

export const PRODUCT_NAME = en.common.productName;

/** Fixed by spec §4.5: this is always the last line of an English export. */
export const DISCLAIMER = en.summary.disclaimer(PRODUCT_NAME);
