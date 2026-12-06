/**
 * Renders the store listing images (#27) from the built extension:
 * `pnpm store:assets`. Not part of the test run and not in CI.
 *
 * Every panel image is the real build on the saved page of a real public
 * abstract: the BMJ meta-analysis in tests/e2e/pmids.ts. The reader's input is
 * entered through the panel's own controls. The captions and the frame around
 * each image are added afterwards. Three panel images are also kept unframed
 * for the landing page, in site/img, and the summary the Export tab downloads
 * is saved as the site's example output, in site/sample.
 *
 * Playwright cannot screenshot the side panel, which is browser UI, so the
 * panel's page is opened in an ordinary tab instead. One thing is changed to
 * make that work: the panel asks for the active tab, which would be itself, so
 * its `chrome.tabs.query` is pointed at the PubMed tab. The content script
 * there answers exactly as it does for the real panel.
 *
 * The PubMed page itself is left out, so no NLM or HHS branding appears in the
 * listing. The fonts are whatever `system-ui` is on the machine that renders
 * the images, so a re-run elsewhere changes every PNG slightly.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { BrowserContext, Page } from '@playwright/test';
import { messagesFor } from '../src/locales';
import { LIVE, expect, openPubMed, test } from '../tests/e2e/fixtures';
import { articleUrl } from '../tests/e2e/pmids';
import {
  BASELINE_RISK,
  BOTTOM_LINE,
  EXPECTED_NNT,
  JA,
  PANEL,
  PICO,
  RATIO_RAW,
  RECORD,
  REGISTRATION_NOTE,
  SEARCH_NOTE,
  blur,
  item,
  openPanelInTab,
  tab,
} from './scenario';

/**
 * `STORE_LOCALE=ja pnpm store:assets:ja` renders the Japanese listing images
 * into store/ja (#82). The default renders the English ones as before, and is
 * the only run that writes the landing site's images and example summary.
 */
const LOCALE = process.env.STORE_LOCALE === 'ja' ? 'ja' : 'en';
const M = messagesFor(LOCALE);
const OUT = LOCALE === 'en' ? 'store' : 'store/ja';
const INPUT =
  LOCALE === 'en'
    ? {
        pico: PICO,
        expectedNnt: EXPECTED_NNT,
        registrationNote: REGISTRATION_NOTE,
        searchNote: SEARCH_NOTE,
        bottomLine: BOTTOM_LINE,
      }
    : JA;
/** Each image's heading and the sentence under it. */
const CAPTIONS_BY_LOCALE: Record<'en' | 'ja', [string, string][]> = {
  en: [
    [
      'See the study design, and why it was detected',
      'The design is read from the publication type and the abstract, with the evidence shown. Change it if you disagree.',
    ],
    [
      'Get the absolute effect, not just the relative one',
      'Apply a ratio from the abstract to a baseline risk and see the ARR and the NNT, with the 95% CI carried over.',
    ],
    [
      'Work through risk of bias, one question at a time',
      'Checklists written for each study design. Each question says what to look for, and whether the abstract can settle it.',
    ],
    [
      'Take a one-page summary to journal club',
      'Citation, question, design, absolute effect, validity and your own bottom line. Copy it as Markdown or text, or download it.',
    ],
    [
      'Your appraisals stay on your device',
      'No account, no server, no analytics. Export a backup, or delete your appraisals, from the settings page.',
    ],
  ],
  ja: [
    [
      '研究デザインと、判定の根拠',
      '文献の種類と抄録から研究デザインを読み取り、根拠も示します。違うと思えば変更できます。',
    ],
    [
      '相対効果から、絶対効果へ',
      '抄録の比を基準のリスクに当てはめ、ARR と NNT を 95% 信頼区間つきで求めます。',
    ],
    [
      'バイアスのリスクを 1 問ずつ',
      '研究デザインごとのチェックリスト。問いごとに確認するポイントと、抄録で答えられるかを示します。',
    ],
    [
      '1 枚の要約を抄読会へ',
      '書誌情報、臨床疑問、研究デザイン、絶対効果、妥当性、あなたの結論。Markdown やテキストでコピーするか、ダウンロードできます。',
    ],
    [
      '吟味は、あなたの端末だけに',
      'アカウントもサーバーも分析もありません。バックアップの書き出しや削除は設定ページから。',
    ],
  ],
};
const CAPTIONS = CAPTIONS_BY_LOCALE[LOCALE];

const OPTIONS = { width: 720, height: 720 };
/** The landing page (#29) shows three of the panel images unframed. */
const SITE_IMAGES = 'site/img';
const ICON = `data:image/svg+xml;base64,${readFileSync('store/icon.svg').toString('base64')}`;

/** Fills a field. `fill` fires the input event Preact listens for. */
async function type(page: Page, selector: string, text: string): Promise<void> {
  await page.locator(selector).fill(text);
}

/** Screenshots the panel, keeping an unframed copy for the landing page when `site` is named. */
async function shoot(page: Page, site?: string): Promise<Buffer> {
  const shot = await page.screenshot();
  if (site && LOCALE === 'en') writeFileSync(`${SITE_IMAGES}/${site}.png`, shot);
  return shot;
}

/** Frames `shot` at 1280×800 beside its caption, and writes it to `path`. */
async function frame(
  context: BrowserContext,
  path: string,
  shot: Buffer,
  size: { width: number; height: number },
  caption: string,
  detail: string,
): Promise<void> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  const image = `data:image/png;base64,${shot.toString('base64')}`;
  await page.setContent(`<!doctype html><html lang="${LOCALE}"><head><style>
    body { margin: 0; width: 1280px; height: 800px; overflow: hidden;
      font-family: system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Hiragino Sans', 'Noto Sans CJK JP', sans-serif;
      background: linear-gradient(135deg, #0b5c6b 0%, #0f7385 100%); color: #fff;
      display: flex; align-items: center; justify-content: space-between; padding: 0 72px;
      box-sizing: border-box; }
    .copy { max-width: ${1280 - 144 - size.width - 64}px; }
    .brand { display: flex; align-items: center; gap: 12px; font-size: 20px; font-weight: 600;
      opacity: .92; margin-bottom: 40px; }
    .brand img { width: 44px; height: 44px; border-radius: 10px; box-shadow: 0 0 0 2px #ffffff33; }
    h1 { font-size: 46px; line-height: 1.15; margin: 0 0 20px; font-weight: 700; letter-spacing: -.01em; }
    p { font-size: 22px; line-height: 1.45; margin: 0; color: #d5ecef; }
    /* Japanese breaks between phrases, not inside a word. */
    :lang(ja) h1, :lang(ja) p { word-break: auto-phrase; letter-spacing: 0; }
    :lang(ja) h1 { text-wrap: balance; }
    .shot { width: ${size.width}px; height: ${size.height}px; border-radius: 12px; overflow: hidden;
      box-shadow: 0 24px 60px #00000055, 0 0 0 1px #00000022; background: #fff; }
    .shot img { width: 100%; height: 100%; display: block; }
  </style></head><body>
    <div class="copy">
      <div class="brand"><img src="${ICON}" alt="">Journal Club Helper</div>
      <h1>${caption}</h1>
      <p>${detail}</p>
    </div>
    <div class="shot"><img src="${image}" alt=""></div>
  </body></html>`);
  await page.locator('.shot img').evaluate((img: HTMLImageElement) => img.decode());
  writeFileSync(path, await page.screenshot());
  await page.close();
}

/** The store's guidance for the small tile is little or no text, so it carries only the name. */
async function promoTile(context: BrowserContext): Promise<void> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 440, height: 280 });
  await page.setContent(`<!doctype html><html><head><style>
    body { margin: 0; width: 440px; height: 280px; overflow: hidden; box-sizing: border-box;
      font-family: system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: linear-gradient(135deg, #0b5c6b 0%, #0f7385 100%); color: #fff;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; }
    img { width: 112px; height: 112px; border-radius: 24px; box-shadow: 0 0 0 3px #ffffff33; }
    h1 { font-size: 32px; margin: 0; font-weight: 700; letter-spacing: -.01em; }
  </style></head><body>
    <img src="${ICON}" alt="">
    <h1>Journal Club Helper</h1>
  </body></html>`);
  await page.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  writeFileSync(`${OUT}/promo-small-440x280.png`, await page.screenshot());
  await page.close();
}

test('store listing images', async ({ context, page, extensionId, serviceWorker }) => {
  // A live run uses a persistent profile, whose saved appraisals would end up
  // in the images and whose earlier answers would be toggled off again.
  test.skip(LIVE, 'Render the store images from saved pages only: unset JCH_LIVE.');

  // The Japanese run uses a browser running in Japanese (JCH_UI_LANG=ja), so
  // the extension follows it as it would for a Japanese reader.
  expect(await serviceWorker.evaluate(() => chrome.i18n.getUILanguage())).toMatch(
    LOCALE === 'ja' ? /^ja/ : /^en/,
  );
  await openPubMed(page, articleUrl(RECORD), 'article');
  await expect(page.locator('#jch-open')).toBeVisible();
  const panel = await openPanelInTab(context, extensionId);
  mkdirSync(SITE_IMAGES, { recursive: true });
  mkdirSync(OUT, { recursive: true });

  // 1. The design header with its evidence, and a PICO the reader has written.
  await panel.locator('.design__evidence-summary').click();
  for (const [key, text] of Object.entries(INPUT.pico)) {
    await type(panel, `#jch-pico-${key}`, text);
  }
  await blur(panel);
  await panel.evaluate(() => window.scrollTo(0, 0));
  await frame(context, `${OUT}/screenshot-1.png`, await panel.screenshot(), PANEL, ...CAPTIONS[0]!);

  // 2. Numbers: the relative risk from the abstract, applied to the usual-care rate.
  await tab(panel, M.tabs.numbers);
  const ratio = panel
    .locator('.numbers__candidate')
    .filter({ has: panel.locator('.numbers__raw', { hasText: RATIO_RAW }) });
  await ratio.locator('.numbers__use').click();
  await type(panel, '#jch-numbers-acr', BASELINE_RISK);
  await panel.locator('.numbers__submit').click();
  await expect(panel.locator('.numbers__nnt')).toHaveText(INPUT.expectedNnt);
  await blur(panel);
  await panel
    .locator('.numbers__result')
    .evaluate((result) => result.scrollIntoView({ block: 'end' }));
  await frame(
    context,
    `${OUT}/screenshot-2.png`,
    await shoot(panel, 'numbers'),
    PANEL,
    ...CAPTIONS[1]!,
  );

  // 3. The appraisal checklist, as far as the abstract goes. It names a
  // registration but not its date, and three databases but nothing beyond
  // them, so both questions stay Unclear, each with what to check.
  await tab(panel, M.tabs.validity);
  for (const [concept, note] of [
    [M.labels.concept('prespecified-question'), INPUT.registrationNote],
    [M.labels.concept('search-comprehensiveness'), INPUT.searchNote],
  ] as const) {
    const question = item(panel, concept);
    await question.locator('.validity-choice--unclear').click();
    await question.getByText(M.validity.addNote).click();
    await question.locator('.validity-note').fill(note);
  }
  await blur(panel);
  await panel
    .locator('.validity-section__title')
    .first()
    .evaluate((title) => {
      title.scrollIntoView({ block: 'start' });
      window.scrollBy(0, -16);
    });
  await frame(
    context,
    `${OUT}/screenshot-3.png`,
    await shoot(panel, 'appraisal'),
    PANEL,
    ...CAPTIONS[2]!,
  );

  // 4. Export, with the reader's bottom line, two of the drafted discussion
  // questions kept as they are, and a 10-minute presenter outline (#83).
  await tab(panel, M.tabs.export);
  await type(panel, '#jch-bottom-line', INPUT.bottomLine);
  const drafts = panel.locator('.export__draft');
  const kept = [
    (await drafts.nth(0).locator('.export__draft-text').textContent()) ?? '',
    (await drafts.nth(1).locator('.export__draft-text').textContent()) ?? '',
  ];
  await drafts.nth(0).getByRole('button').click();
  await drafts.nth(1).getByRole('button').click();
  await panel.locator('#jch-talk-minutes').selectOption('10');
  await blur(panel);
  // From the tab title down, so the bottom line and the kept questions are in the picture.
  await panel.locator('.export__title').evaluate((field) => {
    field.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -16);
  });
  await frame(
    context,
    `${OUT}/screenshot-4.png`,
    await shoot(panel, 'export'),
    PANEL,
    ...CAPTIONS[3]!,
  );

  // The landing site's example output is this appraisal's summary, saved
  // through the panel's own Download button so it is the file a reader gets.
  // The note above it (samplePage in scripts/build-site.mjs) lists what was
  // entered by hand here: change both together.
  const [download] = await Promise.all([
    panel.waitForEvent('download'),
    panel.getByRole('button', { name: M.export.download }).click(),
  ]);
  const summaryPath = LOCALE === 'en' ? 'site/sample/summary.md' : `${OUT}/summary.md`;
  mkdirSync('site/sample', { recursive: true });
  await download.saveAs(summaryPath);
  const summary = readFileSync(summaryPath, 'utf8');
  for (const text of [
    ...Object.values(INPUT.pico),
    INPUT.expectedNnt,
    INPUT.registrationNote,
    INPUT.searchNote,
  ]) {
    expect(summary).toContain(text);
  }
  expect(summary).toContain(INPUT.bottomLine);
  for (const question of kept) expect(summary).toContain(question);
  expect(summary).toContain(M.summary.outlineHeading(10));

  // 5. Settings, where the saved appraisal and the local counters are.
  const options = await context.newPage();
  await options.setViewportSize(OPTIONS);
  await options.route(/^chrome-extension:/, (route) => route.continue());
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await expect(options.locator('body')).toContainText(`PMID ${RECORD.pmid}`);
  await frame(
    context,
    `${OUT}/screenshot-5.png`,
    await options.screenshot(),
    OPTIONS,
    ...CAPTIONS[4]!,
  );

  await promoTile(context);
});
