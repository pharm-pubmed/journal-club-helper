/**
 * Side panel state container (issue #6 support).
 *
 * Hand-rolled on purpose: spec §5 allows no state library. Every tab reads and
 * writes through the actions below, so tab components stay independent of each
 * other and of how the state is persisted (issue #18 autosaves `toAppraisal()`).
 */
import { useEffect, useState } from 'preact/hooks';
import { talkMinutesOf } from '../lib/types';
import type {
  Appraisal,
  DesignClassification,
  ItemAnswer,
  NumbersState,
  Pico,
  PicoField,
  PubMedArticle,
  SourceScope,
  StudyDesign,
  TalkMinutes,
  ValidityAnswers,
  Verdict,
} from '../lib/types';

/**
 * `unreadable`: an abstract page whose content could not be read, so the panel
 * can offer to fetch the same record from NCBI instead (#23).
 */
export type ArticleStatus = 'idle' | 'loading' | 'ready' | 'unsupported' | 'unreadable' | 'error';

export type TabId = 'pico' | 'numbers' | 'validity' | 'export';

export interface AppState {
  status: ArticleStatus;
  article: PubMedArticle | null;
  /** Message shown when status is 'error', 'unsupported' or 'unreadable'. */
  error: string | null;
  /** The PMID of the abstract page that could not be read; set only while 'unreadable'. */
  unreadablePmid: string | null;
  /** The PMID being fetched from NCBI, from the click until the answer (#23). */
  ncbiPending: string | null;
  activeTab: TabId;
  classification: DesignClassification | null;
  designOverride: StudyDesign | null;
  subtypeOverride: string | null;
  pico: Pico;
  numbers: NumbersState;
  validity: ValidityAnswers;
  /** What the reader has in front of them; the default for every item. */
  sourceScope: SourceScope;
  /** Funding and conflicts: recorded, never scored. */
  info: Record<string, string>;
  bottomLine: string;
  /** The questions the reader kept, in order (#83). */
  discussionQuestions: string[];
  /**
   * The draft each kept question came from, by position, or null for one the
   * reader wrote. Panel-only: it keeps an edited draft from being offered again.
   */
  questionSources: (string | null)[];
  /** The presenter outline's talk length; 0 is off (#83). */
  talkMinutes: TalkMinutes;
  /** True once a saved appraisal for the bound PMID has been restored (issue #18). */
  hydrated: boolean;
  /** Set when autosave refuses a write, e.g. the 64 KB per-appraisal cap. */
  saveError: string | null;
}

export const emptyPico = (): Pico => ({ p: '', i: '', c: '', o: '' });

export const emptyNumbers = (): NumbersState => ({
  mode: 'counts',
  inputs: {
    rates: { cerPercent: '', eerPercent: '' },
    counts: { controlEvents: '', controlTotal: '', interventionEvents: '', interventionTotal: '' },
    ratio: { measure: 'RR', estimate: '', ciLow: '', ciHigh: '', acrPercent: '' },
  },
  result: null,
  warnings: [],
  sourceCandidate: null,
});

export const initialState = (): AppState => ({
  status: 'idle',
  article: null,
  error: null,
  unreadablePmid: null,
  ncbiPending: null,
  activeTab: 'pico',
  classification: null,
  designOverride: null,
  subtypeOverride: null,
  pico: emptyPico(),
  numbers: emptyNumbers(),
  validity: {},
  // Most appraisals start from a PubMed abstract, so that is the honest default.
  sourceScope: 'abstract',
  info: {},
  bottomLine: '',
  discussionQuestions: [],
  questionSources: [],
  talkMinutes: 0,
  hydrated: false,
  saveError: null,
});

type Listener = () => void;

class Store {
  private state: AppState = initialState();
  private listeners = new Set<Listener>();

  get(): AppState {
    return this.state;
  }

  set(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...next };
    for (const listener of this.listeners) listener();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Called when the panel binds to a different PMID; tab answers must not leak across articles. */
  resetForArticle(article: PubMedArticle | null): void {
    this.state = {
      ...initialState(),
      activeTab: this.state.activeTab,
      ncbiPending: this.state.ncbiPending,
      article,
    };
    for (const listener of this.listeners) listener();
  }
}

export const store = new Store();

/** Subscribe to a slice. The selector result is compared with Object.is. */
export function useStore<T>(select: (s: AppState) => T): T {
  const [value, setValue] = useState(() => select(store.get()));
  useEffect(() => {
    const read = () => {
      const next = select(store.get());
      setValue((prev) => (Object.is(prev, next) ? prev : next));
    };
    read();
    return store.subscribe(read);
    // The selector is expected to be stable for the component's lifetime,
    // so it is deliberately not part of the dependency array.
  }, []);
  return value;
}

/* ------------------------------------------------------------------- actions */

export const actions = {
  setStatus(status: Exclude<ArticleStatus, 'unreadable'>, error: string | null = null) {
    store.set({ status, error, unreadablePmid: null });
  },

  setUnreadable(pmid: string, error: string | null = null) {
    store.set({ status: 'unreadable', error, unreadablePmid: pmid });
  },

  setNcbiPending(ncbiPending: string | null) {
    store.set({ ncbiPending });
  },

  setActiveTab(activeTab: TabId) {
    store.set({ activeTab });
  },

  setArticle(article: PubMedArticle | null) {
    store.resetForArticle(article);
  },

  setClassification(classification: DesignClassification | null) {
    store.set({ classification });
  },

  setDesignOverride(designOverride: StudyDesign | null) {
    // A subtype belongs to the design it was detected on, so changing the design
    // must not leave "non-inferiority" attached to, say, a cohort study.
    store.set({ designOverride, subtypeOverride: null });
  },

  setSubtypeOverride(subtypeOverride: string | null) {
    store.set({ subtypeOverride });
  },

  setPicoField(field: PicoField, text: string) {
    const key = field.toLowerCase() as keyof Pico;
    store.set((s) => ({ pico: { ...s.pico, [key]: text } }));
  },

  /** Click-to-fill from a highlighted candidate: replace when empty, otherwise append. */
  appendPicoField(field: PicoField, text: string) {
    const key = field.toLowerCase() as keyof Pico;
    store.set((s) => {
      const current = s.pico[key].trim();
      const next = current.length === 0 ? text : `${current} ${text}`;
      return { pico: { ...s.pico, [key]: next } };
    });
  },

  setNumbers(patch: Partial<NumbersState> | ((n: NumbersState) => Partial<NumbersState>)) {
    store.set((s) => ({
      numbers: { ...s.numbers, ...(typeof patch === 'function' ? patch(s.numbers) : patch) },
    }));
  },

  setSourceScope(sourceScope: SourceScope) {
    store.set({ sourceScope });
  },

  setInfoField(fieldId: string, value: string) {
    store.set((s) => ({ info: { ...s.info, [fieldId]: value } }));
  },

  setValidityAnswer(checklistId: string, itemId: string, answer: Partial<ItemAnswer>) {
    store.set((s) => {
      const forChecklist = s.validity[checklistId] ?? {};
      const current: ItemAnswer = forChecklist[itemId] ?? {
        verdict: null,
        note: '',
        source: null,
      };
      return {
        validity: {
          ...s.validity,
          [checklistId]: { ...forChecklist, [itemId]: { ...current, ...answer } },
        },
      };
    });
  },

  setVerdict(checklistId: string, itemId: string, verdict: Verdict | null) {
    actions.setValidityAnswer(checklistId, itemId, { verdict });
  },

  setBottomLine(bottomLine: string) {
    store.set({ bottomLine });
  },

  /** Appends a question: a draft the reader picked, or an empty one to write. */
  addQuestion(text: string, source: string | null = null) {
    store.set((s) => ({
      discussionQuestions: [...s.discussionQuestions, text],
      questionSources: [...s.questionSources, source],
    }));
  },

  setQuestion(index: number, text: string) {
    store.set((s) => ({
      discussionQuestions: s.discussionQuestions.map((q, i) => (i === index ? text : q)),
    }));
  },

  removeQuestion(index: number) {
    store.set((s) => ({
      discussionQuestions: s.discussionQuestions.filter((_, i) => i !== index),
      questionSources: s.questionSources.filter((_, i) => i !== index),
    }));
  },

  /** Swaps a question with its neighbour; a move past either end does nothing. */
  moveQuestion(index: number, by: -1 | 1) {
    store.set((s) => {
      const target = index + by;
      if (index < 0 || index >= s.discussionQuestions.length) return {};
      if (target < 0 || target >= s.discussionQuestions.length) return {};
      const next = [...s.discussionQuestions];
      [next[index], next[target]] = [next[target]!, next[index]!];
      const sources = [...s.questionSources];
      [sources[index], sources[target]] = [sources[target] ?? null, sources[index] ?? null];
      return { discussionQuestions: next, questionSources: sources };
    });
  },

  setTalkMinutes(talkMinutes: TalkMinutes) {
    store.set({ talkMinutes });
  },

  setSaveError(saveError: string | null) {
    store.set({ saveError });
  },

  /**
   * Forget the appraisal held in memory, keeping the bound article, its status
   * and the detected design, so that it is restored from storage again. Used
   * when Settings deletes or imports appraisals under an open panel.
   */
  discardAppraisal() {
    const fresh = initialState();
    store.set({
      designOverride: fresh.designOverride,
      subtypeOverride: fresh.subtypeOverride,
      pico: fresh.pico,
      numbers: fresh.numbers,
      validity: fresh.validity,
      sourceScope: fresh.sourceScope,
      info: fresh.info,
      bottomLine: fresh.bottomLine,
      discussionQuestions: fresh.discussionQuestions,
      questionSources: fresh.questionSources,
      talkMinutes: fresh.talkMinutes,
      hydrated: false,
      saveError: null,
    });
  },

  /** Restore a saved appraisal onto the currently bound article (issue #18). */
  hydrateFrom(appraisal: Appraisal | null) {
    if (!appraisal) {
      store.set({ hydrated: true });
      return;
    }
    store.set({
      classification: appraisal.designDetected ?? store.get().classification,
      designOverride: appraisal.designOverride,
      subtypeOverride: appraisal.subtypeOverride,
      pico: appraisal.pico,
      numbers: appraisal.numbers ?? emptyNumbers(),
      validity: appraisal.validity,
      sourceScope: appraisal.sourceScope,
      info: appraisal.info,
      bottomLine: appraisal.bottomLine,
      discussionQuestions: appraisal.discussionQuestions,
      questionSources: appraisal.discussionQuestions.map(() => null),
      // Absent on appraisals saved before the outline existed.
      talkMinutes: talkMinutesOf(appraisal.talkMinutes),
      hydrated: true,
    });
  },
};

/** The subtype the conditional checklist groups key off; override wins over detection. */
export function effectiveSubtype(s: AppState): string | null {
  if (s.subtypeOverride !== null) return s.subtypeOverride;
  // A detected subtype only applies while the detected design is still in force.
  if (s.designOverride !== null) return null;
  return s.classification?.subtype ?? null;
}

/** The design the checklist and the export use: manual override wins over detection. */
export function effectiveDesign(s: AppState): StudyDesign {
  return s.designOverride ?? s.classification?.design ?? 'unclear';
}

/** Snapshot of the current panel state as a persistable appraisal (issue #18). */
export function toAppraisal(s: AppState, createdAt: number): Appraisal | null {
  if (!s.article) return null;
  const { title, authors, journal, year, doi } = s.article;
  return {
    schemaVersion: 2,
    pmid: s.article.pmid,
    createdAt,
    updatedAt: Date.now(),
    citation: { title, authors, journal, year, doi },
    designDetected: s.classification,
    designOverride: s.designOverride,
    subtypeOverride: s.subtypeOverride,
    pico: s.pico,
    numbers: s.numbers.result || s.numbers.sourceCandidate ? s.numbers : null,
    validity: s.validity,
    sourceScope: s.sourceScope,
    info: s.info,
    bottomLine: s.bottomLine,
    // A blank question is a row being written, not one to keep.
    discussionQuestions: s.discussionQuestions.filter((question) => question.trim() !== ''),
    talkMinutes: s.talkMinutes,
  };
}
