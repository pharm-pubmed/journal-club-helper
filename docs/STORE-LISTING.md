# Chrome Web Store listing

The text and assets for the store listing (#27), ready to paste into the Developer Dashboard. What a reviewer asks about permissions and data is in [CHROMEWEBSTORE.md](../CHROMEWEBSTORE.md), and this file points there rather than repeating it.

Placeholders read `TBD(#nn)`, naming the issue that fills them in. The listing cannot be submitted while any remain. HANDOVER §3 has the command that finds them.

## Store listing tab

| Field              | Value                                                                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name               | `Journal Club Helper: Critical Appraisal`, taken from the manifest                                                                                                                                                              |
| Summary            | Taken from the manifest's `description`, which is the spec §6 text word for word (120 characters, 132 allowed). See below.                                                                                                      |
| Description        | [Below](#description)                                                                                                                                                                                                           |
| Category           | Education. The store now lists Education as a subcategory of Productivity, so this keeps spec §6's reason for choosing Productivity and also puts the item where students and educators look. Check the list in the dashboard.  |
| Language           | English (default) and Japanese. The dashboard keeps one listing per language: paste the Japanese one from [Japanese listing](#japanese-listing).                                                                                |
| Store icon         | `store/icon-128.png`                                                                                                                                                                                                            |
| Screenshots        | `store/screenshot-1.png` … `store/screenshot-5.png`, 1280×800, in the order [below](#screenshots)                                                                                                                               |
| Small promo tile   | `store/promo-small-440x280.png`                                                                                                                                                                                                 |
| Marquee promo tile | Not needed. It is optional and only used if the store features the item.                                                                                                                                                        |
| YouTube video      | None yet. Spec §11 suggests a short demo for the landing page, which could go here too.                                                                                                                                         |
| Official URL       | https://pharm-pubmed.github.io/journal-club-helper/, the landing page. The dashboard only offers sites verified in Google Search Console for the publisher account; leave it empty if it does not offer this one (HANDOVER §3). |
| Homepage URL       | https://pharm-pubmed.github.io/journal-club-helper/                                                                                                                                                                             |
| Support URL        | https://github.com/pharm-pubmed/journal-club-helper/issues                                                                                                                                                                      |
| Support email      | journal.club.helper@gmail.com, also the developer account's contact email                                                                                                                                                       |
| Mature content     | No                                                                                                                                                                                                                              |

`scripts/check-manifest.mjs` fails the build if, in either language, the name is over 75 characters or contains "PubMed", or the summary is over 132 characters. The summary is:

> Structured critical appraisal on PubMed: PICO, study design, NNT/ARR, validity checklist, one-page journal club summary.

The store has no keyword field. The spec §6 keywords (critical appraisal, journal club, evidence-based medicine, PICO, NNT, PubMed) each appear once or twice in the description, where the sentence needs them. The store's guidance warns against keyword stuffing, so do not add more.

## Description

Plain text: the field takes no Markdown or HTML. Paste from the line after the fence to the line before the closing one.

```text
Journal Club Helper puts a critical appraisal template next to the PubMed abstract you are reading, so you can work through a paper for journal club without juggling a worksheet, a calculator and three browser tabs.

It does not summarize papers and it does not tell you what to conclude. It gives you the structure of an appraisal, suggests what can be read from the abstract, and leaves every judgement to you.

WHAT IT DOES
• Study design: detects whether the abstract describes a randomized or non-randomized trial, a cohort, case-control or cross-sectional study, a diagnostic accuracy study, or a systematic review or meta-analysis. It shows the evidence it used, and you can change it.
• PICO: a form for Population, Intervention, Comparison and Outcome. Phrases in the abstract that look relevant are highlighted as suggestions. You write the question.
• Absolute effect: picks out candidate numbers from the abstract and computes the absolute risk reduction (ARR), relative risk reduction (RRR) and number needed to treat or harm (NNT/NNH), with a 95% confidence interval when the numbers allow one. It can also apply a risk, odds or hazard ratio to a baseline risk you choose. You confirm every number before it is used.
• Appraisal checklist: questions written for each study design and built on risk-of-bias thinking. Each one says what to look for, and whether the abstract can settle it or you need the full text.
• One-page summary: citation, clinical question, design, key results with the absolute effect, validity and your bottom line. Copy it as Markdown or plain text, or download it as a file.

WHO IT IS FOR
Medical and pharmacy residents, medical students, nurse practitioners and anyone learning evidence-based medicine who needs to present or discuss a paper.

PRIVACY
• No account, no server and no analytics.
• Your appraisals are saved in your browser, on your device, one per article, and you can export or delete them from the settings page.
• The extension reads the PubMed page you are viewing, and no other site.
• It makes one network request of its own, and only when you ask: if a page cannot be read, you can fetch the same record from NCBI. That request sends the article's PubMed ID and nothing you wrote.

HOW TO USE IT
Open any abstract on pubmed.ncbi.nlm.nih.gov and click the Journal Club button beside the Abstract heading, or the extension's icon in the toolbar. The side panel opens beside the page.

LANGUAGES
English and Japanese. It follows your browser's language, and you can switch on the settings page. The checklists and the summary change language too; the PubMed record and what you type stay as they are.

PLEASE NOTE
This is an educational tool for critical appraisal and journal club. It is not clinical decision support. It gives no recommendation and no clinical advice, and it must not be used to make decisions about patients. It works from the abstract, so check everything against the full text.

Not affiliated with NLM/NIH or HHS. The PubMed wordmark is a registered trademark of the U.S. Department of Health and Human Services.
```

### Wording review

Checked against the store's policies and the spec's positioning (§1, §9):

- **No clinical claims.** No "diagnose", "treat", "recommend", "decision support" (except to deny it), "accurate", "validated" or "evidence-based answer". The effect measures are described as arithmetic the reader confirms.
- **No endorsement.** PubMed is named only to say which site it works on. "Not affiliated with NLM/NIH" appears, as spec §6 requires, and the owner of the mark is named as PubMed's own disclaimer names it (HHS). No NLM, NIH or HHS logo appears in any asset.
- **No overstatement.** The PICO highlights are called suggestions, as the panel itself calls them. The checklist is called what the tab is called.
- **No superlatives or rankings.** No "best", "#1", "fastest", no user counts and no testimonials.
- **No price.** Nothing paid exists in this version, so no price appears in the listing (HANDOVER §7).
- **No named appraisal instruments.** CASP, JBI, CONSORT and the like are not named, as with the checklists themselves (HANDOVER §2, _Editing the checklists_).
- **No AI.** The AI features are not in this version, so the listing does not mention them. The description is rewritten when they ship.

**The name leaves PubMed out (decided 2026-11-15).** PubMed's disclaimer says that unauthorized use of the PubMed marks is prohibited. Spec §6 had settled on `Journal Club Helper: Critical Appraisal for PubMed`, with the word kept out of the lead. Before the first submission the owner chose to leave it out of the name entirely, which was the documented fallback. The summary and the description still use the word, only to say which site the extension works on. If the store or HHS objects to that use too, rewrite the summary without it next.

## Screenshots

1280×800 each, in this order. Spec §6 names the five views. The first four show the side panel and the fifth the settings page, each framed beside a one-line caption. The PubMed page itself is left out, so no NLM or HHS branding appears.

`pnpm store:assets` makes every image in `store/` from the built extension (`store/capture.spec.ts`). The panel's page is rendered in a tab, because Playwright cannot capture the side panel itself, and each image is then framed with its caption. It uses a real public abstract, PMID 36740866 (a BMJ meta-analysis, the saved page the e2e tests use), and enters the reader's input through the panel's own controls. Run it again after any UI change the screenshots show, and look at every image before committing it. The icons come from `store/icon.svg` through `pnpm icons`, which the same command runs first. The `store/` folder is not part of the extension zip.

| File                     | View                                                                              | Caption                                            |
| ------------------------ | --------------------------------------------------------------------------------- | -------------------------------------------------- |
| `store/screenshot-1.png` | The design header with its evidence, and a PICO the reader wrote                  | See the study design, and why it was detected      |
| `store/screenshot-2.png` | Numbers: the abstract's relative risk applied to a baseline risk, NNT with 95% CI | Get the absolute effect, not just the relative one |
| `store/screenshot-3.png` | The appraisal checklist, two questions the abstract leaves open, with notes       | Work through risk of bias, one question at a time  |
| `store/screenshot-4.png` | Export, with the reader's bottom line                                             | Take a one-page summary to journal club            |
| `store/screenshot-5.png` | Settings                                                                          | Your appraisals stay on your device                |

The store's image guidance prefers full-bleed screenshots of the product. These are framed, because the panel is 400 px wide and a full-bleed shot would have to include the PubMed page. If a reviewer objects, render the panel alone on a plain background instead.

## Japanese listing

For the dashboard's Japanese (日本語) listing (#82). The name and the summary come from `src/public/_locales/ja/messages.json`; the description and the screenshots are entered for the Japanese listing in the dashboard.

| Field       | Value                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| Name        | `Journal Club Helper：論文の批判的吟味` (owner, 2026-12-03)                                                         |
| Summary     | `PubMed の抄録の横で論文を批判的吟味：PICO、研究デザイン、NNT／ARR、妥当性チェックリスト、抄読会用の 1 枚の要約。`  |
| Screenshots | `store/ja/screenshot-1.png` … `store/ja/screenshot-5.png`, rendered by `pnpm store:assets:ja` in a Japanese browser |
| Small tile  | `store/ja/promo-small-440x280.png` (the same as the English one)                                                    |

`pnpm store:assets:ja` runs the same scenario as the English images with the reader's input in Japanese (`JA` in `store/scenario.ts`). It also saves that appraisal's summary as `store/ja/summary.md`, for a look at the Japanese export. Look at every image before committing it.

| File                        | Caption                     |
| --------------------------- | --------------------------- |
| `store/ja/screenshot-1.png` | 研究デザインと、判定の根拠  |
| `store/ja/screenshot-2.png` | 相対効果から、絶対効果へ    |
| `store/ja/screenshot-3.png` | バイアスのリスクを 1 問ずつ |
| `store/ja/screenshot-4.png` | 1 枚の要約を抄読会へ        |
| `store/ja/screenshot-5.png` | 吟味は、あなたの端末だけに  |

Description, plain text:

```text
Journal Club Helper は、PubMed で読んでいる抄録の横に批判的吟味のテンプレートを開きます。ワークシート、電卓、いくつものタブを行き来せずに、抄読会のための論文の吟味を進められます。

論文の要約はしませんし、何を結論とすべきかも示しません。吟味の枠組みを用意し、抄録から読み取れることを候補として示し、判断はすべてあなたに委ねます。

できること
・研究デザイン：抄録が、ランダム化比較試験・非ランダム化試験、コホート研究、症例対照研究、横断研究、診断精度研究、システマティックレビュー／メタアナリシスのどれにあたるかを判定します。判定の根拠を示し、あなたが変更することもできます。
・PICO：対象、介入、比較、アウトカムの入力欄。抄録の中の関連しそうな語句を候補として強調表示します。臨床疑問を書くのはあなたです。
・絶対効果：抄録から数値の候補を拾い、絶対リスク減少（ARR）、相対リスク減少（RRR）、治療必要数・害必要数（NNT／NNH）を計算します。数値がそろえば 95% 信頼区間も示します。リスク比、オッズ比、ハザード比を、あなたが選んだ基準のリスクに当てはめることもできます。どの数値も、使う前にあなたが確認します。
・吟味のチェックリスト：研究デザインごとに用意した、バイアスのリスクの考え方に基づく問い。各問いには確認するポイントと、抄録で答えられるか本文が必要かを示しています。
・1 枚の要約：書誌情報、臨床疑問、研究デザイン、絶対効果を含む主な結果、妥当性、あなたの結論。Markdown やテキストでコピーするか、ファイルとしてダウンロードできます。

こんな方に
薬剤師・医師のレジデント、薬学生・医学生、そのほか論文を発表したり議論したりする機会があり、EBM を学んでいる方。

プライバシー
・アカウント、サーバー、分析の仕組みはありません。
・吟味は論文ごとに、あなたの端末のブラウザに保存されます。設定ページから書き出しや削除ができます。
・この拡張機能が読み取るのは、表示している PubMed のページだけです。
・拡張機能自身が行う通信は 1 種類だけで、あなたが求めたときに限ります。ページを読み取れない場合に、同じ論文を NCBI から取得できます。送るのは論文の PubMed ID だけで、あなたが書いた内容は送りません。

使い方
pubmed.ncbi.nlm.nih.gov で論文の抄録を開き、Abstract の見出しの横にある「抄読会」ボタンか、ツールバーの拡張機能のアイコンを押します。ページの横にサイドパネルが開きます。

言語
日本語と英語に対応しています。ブラウザの言語に合わせて切り替わり、設定ページで変えることもできます。チェックリストと要約も切り替わります。PubMed の論文情報と、あなたが入力した内容はそのままです。

ご注意
批判的吟味と抄読会のための教育用ツールです。臨床判断を支援するものではありません。推奨や臨床上の助言は一切行わず、患者さんについての判断に使ってはいけません。抄録をもとにしているので、内容は必ず本文と照らし合わせてください。

NLM／NIH および HHS とは関係ありません。PubMed のワードマークは、米国保健福祉省（HHS）の登録商標です。
```

The Japanese description follows the English one point for point, so the wording review above applies to it as well: no clinical claims, no endorsement, no superlatives, no price, no named instruments and no AI.

## Privacy practices tab

Every answer is in [CHROMEWEBSTORE.md](../CHROMEWEBSTORE.md). Copy it from there, so the form and the record cannot disagree.

| Field                                     | Source in CHROMEWEBSTORE.md                                                            |
| ----------------------------------------- | -------------------------------------------------------------------------------------- |
| Single purpose                            | _Single purpose_                                                                       |
| Permission justifications (one per entry) | _Permission justifications_ and _Optional host permissions_, "Why it is needed" column |
| Remote code                               | _Remote code_: No                                                                      |
| Data usage                                | _Data handling_: the three categories it lists                                         |
| Certifications                            | All three can be ticked (_Data handling_)                                              |
| Privacy policy URL                        | https://pharm-pubmed.github.io/journal-club-helper/privacy/                            |

The test instructions tab takes the reviewer notes at the end of CHROMEWEBSTORE.md.

## Distribution

- **Visibility:** Public.
- **Regions:** All regions.
- **Pricing:** Free. Any later paid feature uses its own billing and does not change this setting.
