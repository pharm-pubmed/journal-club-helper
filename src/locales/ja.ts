/**
 * Japanese messages (#82). Typed against `en.ts`, so every English message has
 * a translation here. Terms follow docs/GLOSSARY.ja.md.
 */
import type { Messages } from './en';

const n = (count: number) => count.toLocaleString('ja-JP');

/** 「吟味 3 件」「吟味 3 件と、読み取れない記録 2 件」, or only the second half. */
function recordsPhrase(readable: number, unreadable: number): string {
  const hidden = `このバージョンで読み取れない記録 ${n(unreadable)} 件`;
  if (unreadable === 0) return `吟味 ${n(readable)} 件`;
  if (readable === 0) return hidden;
  return `吟味 ${n(readable)} 件と、${hidden}`;
}

/** Checklist item headings (#82). Checked against every concept in the checklists by a test. */
const CONCEPTS: Record<string, string> = {
  'accuracy-with-precision': '精度を伴う正確度',
  'allocation-concealment': '割付の隠蔵',
  'allocation-sequence': '割付順序の生成',
  'analysis-population': '解析対象集団',
  applicability: '適用可能性',
  'appropriateness-of-pooling': '統合の妥当性',
  'assay-sensitivity': '検出感度（assay sensitivity）',
  'baseline-balance': 'ベースラインの均衡',
  'case-definition': '症例の定義',
  'certainty-of-evidence': 'エビデンスの確実性',
  'complete-verification': '参照基準による確定の網羅性',
  completeness: 'データの完全性',
  confounding: '交絡',
  'control-selection': '対照の選び方',
  'design-appropriateness': '研究デザインの適切さ',
  'duplicate-screening': '独立した 2 名による選択',
  'effect-measure': '効果指標',
  'exposure-ascertainment': '曝露の確認',
  'exposure-classification': '曝露の分類',
  'exposure-deviation': '曝露からの逸脱',
  'flow-and-timing': '患者の流れとタイミング',
  'focused-question': '明確な臨床疑問',
  heterogeneity: '異質性',
  interpretation: '解釈',
  'interpretation-blinding': '結果判定の盲検化',
  'intervention-deviations': '意図した介入からの逸脱',
  'matching-and-adjustment': 'マッチングと調整',
  measurement: '測定',
  'measurement-validity': '測定の妥当性',
  'missing-data': '欠測データ',
  'missing-outcome-data': 'アウトカムデータの欠測',
  'non-inferiority-analysis-sets': '非劣性の解析対象集団',
  'non-inferiority-interpretation': '非劣性の解釈',
  'non-inferiority-margin': '非劣性マージン',
  'outcome-measurement': 'アウトカムの測定',
  participation: '参加率',
  'patient-selection': '患者の選択',
  precision: '精度',
  prespecification: '事前規定',
  'prespecified-question': '事前に規定された疑問',
  'prespecified-threshold': '事前に規定された閾値',
  prevalence: '有病率',
  'recall-and-interviewer-bias': '想起バイアスと面接者バイアス',
  'reference-standard': '参照基準',
  'residual-confounding': '残余交絡',
  'sampling-frame': '抽出枠',
  'search-comprehensiveness': '検索の網羅性',
  selection: '対象の選択',
  'selection-into-study': '研究への組み入れ',
  'selective-reporting': '選択的報告',
  'small-study-effects': '小規模研究効果',
  'study-quality': '個々の研究の質',
  temporality: '時間的前後関係',
};

export const ja: Messages = {
  common: {
    productName: 'Journal Club Helper',
  },

  app: {
    footer: '批判的吟味の学習用ツールです。臨床上の助言ではありません。',
    settings: '設定',
  },

  tabs: {
    listLabel: '吟味の項目',
    pico: 'PICO',
    numbers: '数値',
    validity: '吟味',
    export: '出力',
  },

  header: {
    etAl: 'ほか',
    viaEutils: 'NCBI E-utilities から取得',
    pmid: (pmid: string) => `PMID ${pmid}`,
  },

  empty: {
    noArticle: 'PubMed の抄録ページを開くと始められます',
    noArticleHint:
      'このパネルは 1 件の論文の抄録を読み取ります（pubmed.ncbi.nlm.nih.gov で、末尾が PMID のアドレス）。検索結果のページやほかのサイトは読み取りません。',
    unreadableTitle: 'このページの抄録を読み取れませんでした',
    unreadableHint: (pmid: string | null) =>
      'この論文には抄録がないか（レターや論説によくあります）、PubMed のページの作りが変わった可能性があります。' +
      '同じ論文を NCBI の E-utilities から取得することもできます。' +
      `送られるのは PMID${pmid ? `（${pmid}）` : ' '}とこの拡張機能の名前だけです。初回はブラウザが許可を求めます。`,
    fetching: (pmid: string) => `PMID ${pmid} を NCBI から取得しています…`,
    fetchFromNcbi: 'NCBI から取得',
    readAgain: 'ページを読み直す',
    errorTitle: 'このページを読み取れませんでした',
    retry: '再試行',
    nothingToAppraise: 'このページには吟味できる内容がありません',
    looking: 'PubMed の抄録を探しています…',
  },

  labels: {
    design: {
      rct: 'ランダム化比較試験',
      'non-randomized-trial': '非ランダム化試験',
      cohort: 'コホート研究',
      'case-control': '症例対照研究',
      'cross-sectional': '横断研究',
      'sr-ma': 'システマティックレビュー／メタアナリシス',
      diagnostic: '診断精度研究',
      unclear: '判定できず',
    },
    designUnclearOption: '不明・その他',
    subtype: {
      parallel: '並行群間',
      crossover: 'クロスオーバー',
      cluster: 'クラスター',
      'non-inferiority': '非劣性',
      'systematic-review': 'システマティックレビュー',
      'meta-analysis': 'メタアナリシス',
      'network-meta-analysis': 'ネットワークメタアナリシス',
    },
    subtypeLine: {
      'non-inferiority': '非劣性デザイン',
      equivalence: '同等性デザイン',
      crossover: 'クロスオーバーデザイン',
      cluster: 'クラスターランダム化デザイン',
      parallel: '並行群間デザイン',
      'systematic-review': 'システマティックレビュー',
      'meta-analysis': 'メタアナリシス',
      'network-meta-analysis': 'ネットワークメタアナリシス',
    },
    subtypeLineFallback: (subtype: string) => `${subtype} デザイン`,
    designWithSubtype: (design: string, subtype: string) => `${design}（${subtype}）`,
    confidence: {
      high: '文献の種類から判定',
      medium: '抄録の語句から判定',
      low: '判定できず',
    },
    evidenceKind: { 'publication-type': '文献の種類', keyword: '抄録の語句' },
    section: { 'internal-validity': '内的妥当性', applicability: '適用可能性' },
    sourceScope: {
      abstract: '抄録のみ',
      'full-text': '本文',
      supplement: '補足資料',
      protocol: 'プロトコル',
      registry: '試験登録',
      other: 'その他の資料',
    },
    evidenceNeed: {
      abstract: 'たいていは抄録で答えられます。',
      'full-text': 'たいていは本文が必要です。抄録にここまで書かれることはまれです。',
      'protocol-or-registry': 'たいていはプロトコル、統計解析計画書、または試験登録が必要です。',
    },
    verdict: { yes: 'はい', no: 'いいえ', unclear: '不明' },
    pico: { P: '対象', I: '介入', C: '比較', O: 'アウトカム' },
    /** The heading of each checklist item, keyed by its `concept`. */
    concept: (concept: string): string => CONCEPTS[concept] ?? concept,
  },

  design: {
    key: '研究デザイン:',
    setManually: '手動で設定',
    noSubtype: '細分類なし',
    evidence: (count: number) => `根拠（${count}）`,
    design: 'デザイン',
    subtype: '細分類',
    reset: '判定結果に戻す',
    notDetectedHint:
      '文献の種類にも抄録の語句にも、研究デザインに当てはまるものがありませんでした。チェックリストと出力をこの論文に合わせるため、下から選んでください。',
    suggested: (what: string) => `自動判定の結果は「${what}」でした。`,
    foundNoSubtype: '自動判定では細分類は見つかりませんでした。',
  },

  pico: {
    title: '臨床疑問',
    intro:
      '臨床疑問を自分の言葉で書いてください。下の強調表示は、手がかりになる語句を機械的に拾った候補で、内容を抽出したものではありません。拾えないものも多いので、自分で文章を選択して入れるのが基本です。',
    placeholder: {
      P: '例：肺炎で入院した成人',
      I: '例：アモキシシリン内服 5 日間',
      C: '例：プラセボ、または同じ薬を 10 日間',
      O: '例：30 日以内の死亡',
    },
    clear: '消去',
    clearField: (field: string) => `「${field}」を消去`,
    markTitle: (field: string, reason: string, also: string[]) => {
      const cue =
        reason === 'numeric result' ? '結果の数値を含むため' : `抄録に “${reason}” とあるため`;
      const tail =
        also.length > 0
          ? `同じ箇所は${also.map((name) => `「${name}」`).join('と')}の候補でもあります。`
          : '';
      return `${cue}、「${field}」の候補にしています。${tail}`;
    },
    markLabel: (text: string, field: string) => `“${text}” を「${field}」に追加`,
    added: (field: string) => `「${field}」に追加しました。`,
    alsoAddTo: 'ほかの欄にも追加',
    addSelectionTo: '選択した文章の追加先',
    abstract: '抄録',
    showCandidates: '候補を表示',
    viewerNote: '抄録の写しです。PubMed のページ自体は変更しません。',
    helpSummary: '文章を欄に入れる方法',
    help: [
      '強調表示された語句をクリックすると、その欄に追加されます。',
      '抄録の文章を選択すると、追加先の欄を選べます。',
      'キーボード：Tab で強調表示に移動して Enter を押します。自由に選択するには、カーソルブラウジング（F7）をオンにし、Shift と矢印キーで選択して Enter を押します。',
      'すでに文章がある欄には、後ろに追加されます。上書きはしません。',
    ],
    fromTitle: 'タイトルから',
    addTitleTo: (field: string) => `タイトルを「${field}」に追加`,
    abstractText: '抄録の本文',
    chooserLabel: 'この語句を入れる PICO の欄を選ぶ',
    addTo: (field: string) => `「${field}」に追加`,
    close: '閉じる',
    noAbstract: 'このページには抄録がないため、強調表示はありません。上の 4 つの欄は使えます。',
  },

  validity: {
    title: '批判的吟味',
    sectionLede: {
      'internal-validity':
        'この研究が、自ら立てた疑問にどこまで答えられるかを見ます。方法を評価してください。手元の資料に書かれていない場合、それは確認できる範囲の限界であって、研究の欠点が見つかったわけではありません。',
      applicability:
        '上とは別の問いです。この研究から言えることが、目の前の患者さんにも当てはまるかを見ます。研究として確かでも当てはまらないことがあり、当てはまりそうでも研究として不確かなことがあります。',
    },
    unanswered: '未回答',
    clear: '取り消す',
    clearAnswer: (item: string) => `「${item}」の回答を取り消す`,
    readIn: '確認した資料',
    inherited: (scope: string) => `${scope}（全体の設定）`,
    lookFor: '確認するポイント',
    why: 'なぜ重要か',
    note: 'メモ',
    addNote: 'メモを追加',
    noteFor: (item: string) => `「${item}」のメモ`,
    notePlaceholder: 'この点について議論したいこと',
    extraChecks: '上の項目に加えて確認する項目',
    recordedNotScored: '記録のみ（評価には含めません）',
    answered: (answered: number, total: number) => `${total} 項目中 ${answered} 項目に回答`,
    tally: (count: number, verdict: string) => `${verdict} ${count}`,
    scopeTitle: 'どの資料をもとに吟味していますか？',
    scopeHint:
      '吟味と一緒に保存され、すべての項目の初期設定になります。出力を読む人に、何をもとに判断したかが伝わります。',
    lede: '「不明」は、手元の資料に書かれていないという意味です。根拠についての正直な答えであって、研究の減点ではありません。',
    helpSummary: '「はい」「いいえ」「不明」の意味',
    designNotDetected:
      '研究デザインを判定できませんでした。上の欄で選ぶか、この汎用チェックリストを使ってください。',
  },

  export: {
    title: '1 枚の要約',
    noArticle: 'このパネルに PubMed の論文が読み込まれていないため、出力できるものがありません。',
    bottomLine: '結論（自分の言葉で）',
    bottomLineHint: (product: string) =>
      `この論文から何が言えると考えるか、それをどの程度重視するかを、1〜2 文で書いてください。${product} が代わりに書くことはありません。入力したとおりに要約に入り、空欄なら空欄のままです。`,
    bottomLinePlaceholder:
      '例：絶対効果は大きいが、試験は早期中止され、アウトカム評価も盲検化されていない。効果の大きさを信じる前に本文を確認したい。',
    copyMarkdown: 'Markdown をコピー',
    copyText: 'テキストをコピー',
    download: '.md をダウンロード',
    copied: {
      markdown: 'Markdown をクリップボードにコピーしました。',
      text: 'テキストをクリップボードにコピーしました。',
    },
    saved: (filename: string) => `${filename} をダウンロードフォルダに保存しました。`,
    copyBlocked: (reason: string | null) =>
      `ブラウザがコピーを許可しませんでした${reason === null ? '' : `（${reason}）`}。`,
    noClipboard: 'このブラウザでは、パネルからクリップボードを使えません。',
    clipboardFallback:
      '下のプレビューの文章を選択して自分でコピーするか（Ctrl+C、Mac では Cmd+C）、「.md をダウンロード」を使ってください。',
    buildFailed: (reason: string | null) =>
      `ファイルを作れませんでした${reason === null ? '' : `（${reason}）`}。代わりに下のプレビューをコピーできます。`,
    preview: 'プレビュー（ボタンでコピーされる内容そのもの）',
    wrap: '長い行を折り返す',
    discussionTitle: '議論したい問い',
    discussionHint:
      'ここに残した問いだけが、この順番で要約に入ります。下の下書きは、「いいえ」「不明」と判定した項目と研究デザインから作ったものです。聞きたいことに合わせて書き直してください。',
    noQuestions: 'まだ問いはありません。要約には、番号だけの空行が入ります。',
    questionLabel: (n: number) => `問い ${n}`,
    moveUp: (n: number) => `問い ${n} を上へ`,
    moveDown: (n: number) => `問い ${n} を下へ`,
    remove: (n: number) => `問い ${n} を削除`,
    addBlank: '問いを追加',
    draftsTitle: (count: number) => `この吟味からの下書き（${count}）`,
    addDraft: '追加',
    draftAdded: '追加済み',
    outlineLabel: '発表の構成案',
    outlineHint:
      '発表の時間配分を要約の最後に加えます。各項目は要約の該当する節を指すだけで、新しい内容は加えません。',
    outlineOff: 'なし',
    outlineMinutes: (n: number) => `${n} 分`,
  },

  errors: {
    readFailed: 'パネルがページを読み取れませんでした。',
    notGranted: '許可されなかったため、NCBI には接続していません。何も送っていません。',
    noPermissionsApi:
      'このブラウザでは、NCBI からの取得に必要な許可を出せません。何も送っていません。',
    ncbi: {
      notPmid: (pmid: string) => `「${pmid}」は PMID ではありません。`,
      timeout: 'NCBI から時間内に応答がありませんでした。少し待ってから再度お試しください。',
      network: (cause: string) => `NCBI に接続できませんでした：${cause}`,
      cutOff: (cause: string) => `NCBI からの応答が途中で切れました：${cause}`,
      rateLimit: 'NCBI からアクセスを控えるよう求められました。数秒待ってから再度お試しください。',
      http: (status: number) => `NCBI が HTTP ${status} を返しました。`,
      notXml: 'NCBI から XML ではないデータが返ってきました。',
      book: (pmid: string) =>
        `PubMed の記録 ${pmid} は書籍または書籍の章のため、このパネルでは吟味できません。`,
      notFound: (pmid: string) => `NCBI には PubMed の記録 ${pmid} がありません。`,
      noAbstract: (pmid: string) => `PubMed の記録 ${pmid} には抄録がありません。`,
    },
    storage: {
      notPreserved:
        '保存済みの吟味を安全に退避できなかったため、置き換えていません。ストレージの空きを作るか、既存の記録を復旧してから、もう一度お試しください。',
      noPmid: 'この論文には使える PubMed ID がないため、保存できません。',
      tooLarge: (kb: number, limitKb: number) =>
        `この吟味は大きすぎて保存できません（${kb} KB。上限は 1 論文あたり ${limitKb} KB）。メモを短くしてから、もう一度お試しください。`,
      notJson:
        'このファイルは正しい JSON ではありません。この拡張機能で書き出したファイルを選んでください。',
      notExport: 'このファイルは Journal Club Helper の書き出しファイルではありません。',
      olderVersion:
        'このバックアップは、チェックリストが変わる前の古いバージョンで書き出されたため、読み込めません。ここにあるデータは何も変更していません。',
      otherVersion:
        'このファイルは別のバージョンの拡張機能で書き出されたため、読み込めません。ここにあるデータは何も変更していません。',
      noList:
        'このファイルには正しい吟味の一覧がありません。ここにあるデータは何も変更していません。',
      nothingToImport:
        'このファイルには、吟味も、復元できる利用回数も含まれていません。ここにあるデータは何も変更していません。',
      noneReadable:
        'このファイルの吟味はどれも読み取れなかったため、何も読み込んでいません。ここにあるデータは何も変更していません。',
      importStopped: (imported: number, skipped: number, cause: string) =>
        `読み込みが途中で止まりました。${imported} 件を書き込み、${skipped} 件は読み込んでいません。それまでの書き込みや削除は元に戻していません。${cause}`,
      storageFailed: 'ブラウザのストレージを更新できませんでした。',
    },
  },

  numbers: {
    title: '絶対効果と NNT',
    lead: '抄録に書かれた結果を選ぶか、自分で入力してください。求められるまで計算はしません。',
    detected: 'この抄録で見つかった数値',
    none: 'この抄録には数値の結果が見つかりませんでした',
    noneHint:
      '抄録では数値が文章に埋もれていたり、本文にしか書かれていなかったりします。下に手で入力してください。',
    kindBadge: { 'percent-pair': '割合の組', 'fraction-pair': 'n / N', ratio: '比' },
    kindTitle: {
      'percent-pair': '割合（%）で示された 2 群のイベント発生率',
      'fraction-pair': '2 群それぞれのイベント数と人数',
      ratio: '相対指標：リスク比、ハザード比、またはオッズ比',
    },
    use: '使う',
    useLabel: (raw: string) => `${raw} を計算に使う`,
    inUse: '計算に使用中',
    calculator: '計算',
    modesLabel: '抄録から得られる数値の形',
    mode: { rates: '割合', counts: '件数', ratio: '比' },
    modeHint: {
      rates: '2 群のイベント発生率（%）。割合には群の人数が含まれないため、信頼区間は出せません。',
      counts: '各群のイベント数と人数。データから 95% 信頼区間を計算できるのは、この形だけです。',
      ratio:
        'RR、HR、OR と、それを当てはめる基準のリスク。比の 95% 信頼区間を入れると、区間も換算します。',
    },
    controlGroup: '対照群',
    interventionGroup: '介入群',
    cerField: 'イベント発生率（CER）',
    eerField: 'イベント発生率（EER）',
    events: 'イベント数',
    participants: '人数',
    measure: '指標',
    measureLabel: {
      RR: 'RR（リスク比）',
      HR: 'HR（ハザード比）',
      OR: 'OR（オッズ比）',
    },
    estimate: '推定値',
    ciLow: '95% 信頼区間の下限（任意）',
    ciHigh: '95% 信頼区間の上限（任意）',
    acr: '想定する対照群イベント発生率（ACR）',
    acrHint:
      'この比を当てはめたい、治療しない場合のリスク。この試験、ガイドライン、目の前の患者さんなどから決めます。論文ではなく、あなたの判断です。',
    whichControl: 'どちらが対照群ですか？',
    firstInSentence: '（文中で 1 つ目）',
    secondInSentence: '（文中で 2 つ目）',
    noLongerMatch:
      '入力欄の値が、抄録のどちらの値とも一致しなくなりました。選び直すと読み込み直します。自分の数値のままでもかまいません。',
    manualControl:
      '対照群の欄に入れた値を、治療しない群として扱います。入れ替えると「利益」が「害」になるので、確認してください。',
    swap: '対照群と介入群を入れ替える',
    yourCall: '抄録にはどちらがどの群か書かれていないので、ここはあなたが判断してください。',
    calculate: '計算する',
    clear: '消去',
    noResult:
      'まだ結果はありません。欄を埋めて「計算する」を押すか、見つかった数値の「使う」を押してください。',
    result: '結果',
    direction: (nnt: number | null, harm: boolean) =>
      nnt === null
        ? '2 群のイベント発生率が同じなので、NNT にする絶対差がありません。'
        : harm
          ? `この研究では、対照ではなく介入を約 ${nnt} 人に行うごとに、イベントが 1 件多く起こります。`
          : `この研究では、対照ではなく介入を約 ${nnt} 人に行うごとに、イベントが 1 件防がれます。`,
    crossingTitle: 'このデータは利益とも害とも矛盾しません',
    crossing: (low: string, high: string, nntLow: number | null, nntHigh: number | null) => {
      const ends: string[] = [];
      if (nntLow !== null) ends.push(`利益側の端で NNTB ${nntLow}`);
      ends.push('中央でまったく差なし');
      if (nntHigh !== null) ends.push(`害側の端で NNTH ${nntHigh}`);
      return [
        `ARR の 95% 信頼区間は ${low} から ${high} パーセントポイントで、0 を含みます。`,
        `そのため NNT の範囲は無限大をまたぎます：${ends.join('、次に')}。`,
        'このデータは利益とも害とも矛盾しないため、上の NNT の値だけを取り出して読まないでください。',
      ];
    },
    cer: '対照群イベント発生率（CER）',
    eer: '介入群イベント発生率（EER）',
    ari: '絶対リスク増加（ARI）',
    arr: '絶対リスク減少（ARR）',
    rri: '相対リスク増加（RRI）',
    rrr: '相対リスク減少（RRR）',
    points: (value: string) => `${value} パーセントポイント`,
    rrrUndefined: '定義できません（対照群にイベントがありません）',
    ciForArr: 'ARR の 95% 信頼区間',
    ciForAri: 'ARI の 95% 信頼区間',
    ciRange: (low: string, high: string) => `${low} から ${high} パーセントポイント`,
    ratesNoCi:
      '2 つの割合には群の人数が含まれないため、この推定値には信頼区間がありません。抄録にイベント数と人数があれば、「件数」に切り替えると求められます。',
    required: (field: string) => `${field}を入力してください。`,
    enterNumber: '数値を入力してください。',
    enterPercent: '0〜100 の割合を入力してください。',
    enterWhole: '整数を入力してください。',
    enterWholeMin: (minimum: number) => `${minimum} 以上の整数を入力してください。`,
    enterRatio: '0 より大きい比を入力してください。',
    enterAcr: '0 より大きく 100 より小さい割合を入力してください。',
    bothEnds: '区間は両端を入力するか、両方とも空欄にしてください。',
    fieldName: {
      cer: '対照群のイベント発生率',
      eer: '介入群のイベント発生率',
      controlEvents: '対照群のイベント数',
      controlTotal: '対照群の人数',
      interventionEvents: '介入群のイベント数',
      interventionTotal: '介入群の人数',
      estimate: (measure: string) => `${measure} の推定値`,
      acr: '想定する対照群イベント発生率',
      ciLow: '信頼区間の下限',
      ciHigh: '信頼区間の上限',
    },
    thrown: (message: string) => {
      // The English messages of effect-measures.ts; tests pin each pattern.
      const exceeds = /\((\d+)\) cannot exceed \w+ \((\d+)\)/.exec(message);
      if (exceeds) return `イベント数（${exceeds[1]}）が人数（${exceeds[2]}）を超えています。`;
      if (/implies an event rate above 100/.test(message)) {
        return 'この比と想定する対照群イベント発生率では、介入群イベント発生率が 100% を超えてしまいます。値を確認してください。';
      }
      if (/must be a proportion|must be a whole number|must be a ratio/.test(message)) {
        return 'この欄の値は計算に使えません。値を確認してください。';
      }
      // Unknown to this catalog: the English says more than a guess would.
      return message;
    },
    noDifference: (arr: string) => `点推定値に差なし（ARR ${arr}）`,
    // Spaced, so the crossing form does not read as one continuous range.
    rangeTo: ' 〜 ',
    nntWithCi: (head: string, interval: string) => `${head}（95% 信頼区間 ${interval}）`,
    baselineWarning: (acr: string) =>
      `この絶対効果は、想定した対照群イベント発生率 ${acr} から推定したものです。治療しない場合のリスクがその値に近い患者さんにしか当てはまりません。`,
    oddsRatioWarning:
      '対照群のイベント発生率が高い場合（おおむね 10〜20% 超）、オッズ比はリスクの変化を大きく見せます。',
    hazardRatioWarning:
      'ハザード比を累積の発生率に当てはめるのは近似です。想定する時間軸を、対照群イベント発生率の時間軸と一致させる必要があります。',
    caseControlCaveat:
      '症例対照研究はアウトカムをもとに対象を選ぶため、症例群と対照群で曝露のあった人の割合はリスクではなく、そこから ARR、NNT、NNH は読み取れません。成り立つのは、研究が報告するオッズ比を、自分で選んだ基準のリスクに当てはめる方法です。',
    crossSectionalCaveat:
      '横断研究はある一時点の有病率を測るため、これらの割合はリスクではなく有病率です。その差は有病率の差であり、そこから読んだ NNT や NNH は、引き起こされた（または防がれた）イベントの数を表しません。',
    howSummary: '計算方法',
    how: [
      {
        formula: 'ARR = CER − EER',
        text: '対照群のイベント発生率から介入群のものを引いた値です。患者 100 人あたりのイベント数として読みます。NNT のもとになる数値で、抄録で最も省かれやすいものです。',
      },
      {
        formula: 'RRR = ARR ÷ CER',
        text: '同じ差を、対照群のリスクに対する割合で表したものです。イベントが多くても少なくても同じに見えるため、相対的な減少はわずかな絶対効果を大きく見せることがあります。',
      },
      {
        formula: 'NNT = 1 ÷ ARR（切り上げ）',
        text: 'イベントを 1 件防ぐために何人を治療するか。人数に端数はないので切り上げます。ARR が負の場合も同じ計算をし、NNH（イベントが 1 件多く起こるのに要する治療人数）として示します。',
      },
      {
        formula: '95% 信頼区間',
        text: '「件数」では、ARR の Wald 区間（リスク差 ± 1.96 標準誤差）を求め、逆数にして NNT の両端を出します。「比」では、比の区間を入力すると、推定値と同じ基準のリスクで同じように換算します。割合だけでは群の人数がわからないため、「割合」では点推定のみで区間は出ません。ARR の区間が 0 を含むと、NNT の両端は無限大をはさんで反対側になります。',
      },
      {
        formula: 'RR または HR から：EER = 比 × ACR',
        text: '相対指標は、当てはめる基準のリスクを与えてはじめて絶対効果になります。同じ比でも、リスクの高い集団と低い集団では NNT が大きく変わるので、想定する対照群イベント発生率は論文ではなくあなたの判断です。',
      },
      {
        formula: 'OR から：EER = (OR × ACR) ÷ (1 − ACR + OR × ACR)',
        text: 'オッズ比はオッズを通して換算する必要があるため、同じ大きさの OR と RR でも絶対効果は同じになりません。イベントが多いほど差は広がり、対照群でおおむね 10〜20% を超えると、OR をリスク比のように読むとリスクの変化を過大に見積もります。',
      },
      {
        formula: 'ハザード比',
        text: 'ハザード比は、時間とともにイベントがどれだけ速く積み重なるかを表します。1 つの累積リスクに当てはめるのは近似で、入力した対照群イベント発生率が試験と同じ追跡期間のものである場合にだけ成り立ちます。',
      },
    ],
    howFootnote:
      'これらの数値は研究の対象集団についてのもので、目の前の 1 人の患者さんについてではありません。論文を読むための補助であり、治療の推奨ではありません。',
    cochrane: 'Cochrane Handbook 第 12 章 §12.5',
    cebm: 'CEBM Oxford：治療必要数（NNT）',
  },

  summary: {
    absoluteEffectMissing: '抄録には絶対効果が報告されていません。',
    absoluteEffectNotCalculated: 'この吟味では絶対効果を計算していません。',
    untitled: 'タイトルなし',
    noCitation: '書誌情報は記録されていません。',
    noNote: '（メモなし）',
    nothingFlagged: 'なし。',
    numberNotesHeading: '数値についての注意：',
    setManually: '手動で設定。',
    notDetected:
      '文献の種類からも抄録の語句からも研究デザインを判定できなかったため、以下では汎用チェックリストを用いています。',
    noItems: 'チェックリストのこの部分には項目がありません。',
    appraisalHeading: '批判的吟味',
    fundingHeading: '資金提供と利益相反',
    notesHeading: '指摘した項目についてのメモ',
    appraisedFrom: (scope: string) => `吟味に用いた資料：${scope}。`,
    unclearIsALimit:
      '「不明」の判定は、上の資料ではその問いに答えが出ないことを意味します。読み手が確認できた範囲の限界を記録したものであり、研究に欠点が見つかったという意味ではありません。項目を別の資料で確認した場合は、その資料を判定の横に示しています。',
    groupIsAdditional:
      'これらは追加の確認項目です。内的妥当性の項目はすべてこの試験にも当てはまり、以下の内容によって上の項目が置き換えられたり緩められたりすることはありません。',
    nonInferiorityCaution:
      'この結果は、検定されたアウトカムを超えて広げないでください。非劣性の所見は、事前に規定された 1 つのエンドポイントと 1 つのマージンについてのものです。同等性の所見でも優越性の所見でもなく、ほかのエンドポイントについては何も述べていません。事前に規定された検定に含まれていなかったアウトカムは、イベントがどれほど少なくても非劣性を主張する根拠になりません。両群ともイベントがなかったアウトカムについては、何かを読み取る前に、何が事前に規定されていたか、推定値の精度がどの程度かを確認してください。',
    applicabilityIsNotValidity:
      '適用可能性は内的妥当性とは別の問題です。申し分なく実施された試験でも目の前の患者に当てはまらないことがあり、方法論に弱点のある試験でもまさに目の前の患者についての試験であることがあります。以下は、研究の実施方法についての判定ではありません。',
    fundingIsNotScored:
      '事実として記録するもので、判定（はい／いいえ／不明）は付けません。企業からの資金提供はそれ自体ではバイアスの原因ではありません。空欄は、ここに何も記録しなかったことを意味し、記録すべきことがなかったという意味ではありません。',
    notRecorded: '記録なし。',
    notesNoHeading:
      '「いいえ」と答えた項目（研究について、または目の前の患者への当てはまりについて、読み手が下した判断）：',
    notesUnclearHeading:
      '「不明」と答えた項目（用いた資料ではこれらに答えが出ないということであり、研究に不利な所見ではありません）：',
    etAl: 'et al',
    subtypeSetManually: (label: string) => `${label}（手動で設定）`,
    detected: (source: string, evidence: string | null) =>
      evidence === null ? `${source}。` : `${source}。根拠：${evidence}。`,
    evidenceItem: (value: string, kind: string) => `${value}（${kind}）`,
    evidenceJoin: '、',
    relativeEffect: (measure: string, estimate: string, ci: string | null) =>
      `${measure} ${estimate}${ci === null ? '' : `（95% 信頼区間 ${ci}）`}`,
    ari: '絶対リスク増加（ARI）',
    arr: '絶対リスク減少（ARR）',
    rri: '相対リスク増加（RRI）',
    rrr: '相対リスク減少（RRR）',
    percentagePoints: (value: string) => `${value} パーセントポイント`,
    withCi: (point: string, low: string, high: string) =>
      `${point}（95% 信頼区間 ${low} から ${high}）`,
    notCalculable: '計算できません（対照群にイベントがありません）',
    reportedRelativeEffect: '報告された相対効果',
    cerAssumed: '想定した対照群イベント発生率（CER）',
    cer: '対照群イベント発生率（CER）',
    eer: '介入群イベント発生率（EER）',
    withSource: (verdict: string, source: string) => `${verdict}（資料：${source}）`,
    item: (position: number, text: string) => `項目 ${position}：${text}`,
    picoHeading: '臨床疑問（PICO）',
    picoColumns: ['要素', '内容'],
    designHeading: '研究デザイン',
    resultsHeading: '主な結果',
    bottomLineHeading: '結論（自分の言葉で）',
    discussionHeading: '議論したい問い',
    appraisalColumns: ['#', '項目', '判定'],
    textHeading: (heading: string) => `【${heading}】`,
    verdictLine: (verdict: string) => `判定：${verdict}`,
    // A sentence the reader wrote in English keeps English punctuation, and one
    // already closed in either script is left alone.
    endSentence: (text: string) => {
      if (/[.!?。！？．…」』]$/.test(text)) return text;
      return /[\x21-\x7e]$/.test(text) ? `${text}.` : `${text}。`;
    },
    // Japanese runs sentences on without a space, except after a sentence the
    // reader typed in English.
    joinSentences: (parts: string[]) =>
      parts.reduce(
        (joined, part) =>
          joined === '' ? part : `${joined}${/[\x21-\x7e]$/.test(joined) ? ' ' : ''}${part}`,
        '',
      ),
    labelled: (label: string, value: string) => `${label}：${value}`,
    labelColon: '：',
    disclaimer: (product: string) =>
      `${product} を用いて教育目的で作成しました。内容は必ず論文の本文と照らし合わせてください。`,
    outlineHeading: (minutes: number) => `発表の構成案（${minutes} 分）`,
    outlineLead:
      '時間は発表全体を決まった割合で分けたもので、合計は発表時間と一致します。各項目は上の節を指すだけで、構成案が新しく加える内容はありません。',
    outlineColumns: ['時間', '節', '要約の該当箇所'],
    outlinePico: (written: boolean): string => (written ? '上の PICO' : 'まだ書かれていません'),
    outlineResults: '「主な結果」の節',
    outlineResultsNoted: (nnt: string) => `${nnt}（「主な結果」の注記も参照）`,
    outlineAppraisal: (no: number[], unclear: number[]) => {
      const parts = [
        ...(no.length === 0 ? [] : [`項目 ${no.join('、')} を「いいえ」と判定`]),
        ...(unclear.length === 0 ? [] : [`項目 ${unclear.join('、')} を「不明」と判定`]),
      ];
      return parts.length === 0 ? '「いいえ」「不明」と判定した項目はありません' : parts.join('／');
    },
    outlineBottomLine: (written: boolean) => (written ? '上に書いた結論' : 'まだ書かれていません'),
    outlineDiscussion: (count: number) =>
      count === 0 ? '参加者からの問い' : `上の問い（${count} 問）`,
  },

  discussion: {
    fromItem: (
      verdict: 'no' | 'unclear',
      concept: string,
      note: string | null,
      applicability: boolean,
    ) => {
      const quoted = note === null ? '' : `（メモ：${note}）`;
      const judged = `「${concept}」は「${verdict === 'no' ? 'いいえ' : '不明'}」と判定しました${quoted}。`;
      if (applicability) {
        return verdict === 'no'
          ? `${judged}自分たちの患者にとって、この結果の意味はどこまで限られるでしょうか？`
          : `${judged}自分たちの患者に当てはまるかを決めるには、何が分かればよいでしょうか？`;
      }
      return verdict === 'no'
        ? `${judged}これによって、結果から言えることはどこまで限られるでしょうか？`
        : `${judged}何が分かれば判断できるでしょうか？ 実際に問題があったとしたら、読み方は変わりますか？`;
    },
    prompts: {
      rct: '比較対照は、自分たちの患者がふだん受けている治療と同じですか？',
      'non-randomized-trial':
        'ランダム化がない中で、誰が介入を受けるかは何で決まりましたか？ それは比較をどう偏らせうるでしょうか？',
      cohort:
        '測定されたものも、されなかったものも含めて、それだけで結果を説明できてしまう交絡因子はありますか？',
      'case-control':
        '曝露ではなく対照の選び方が、症例との比較を左右している可能性はありませんか？',
      'cross-sectional':
        '曝露とアウトカムを同時に測っています。どちらが先かを示すものはありますか？',
      'sr-ma':
        '含まれた研究は、統合した 1 つの推定値が意味をもつほど似ていますか？ 研究間の違いは何で説明できますか？',
      diagnostic:
        'この検査は、自分たちの診療の流れのどの段階で、どのような患者に使うことになりますか？',
      unclear: 'この研究のデザインは何で、そのデザインからはどこまでの主張が言えますか？',
    },
    nonInferiority:
      '非劣性マージンの大きさまで効果が劣ることを、自分たちは受け入れられますか？ そのマージンは、試験の前に根拠をもって決められていましたか？',
  },

  pageButton: {
    label: '抄読会',
    title: '批判的吟味のパネルを開く',
    stale: 'ページを再読み込み',
    staleTitle: '拡張機能が更新されました。パネルを使うには、このページを再読み込みしてください。',
  },

  action: {
    active: 'Journal Club Helper を開く',
    idle: 'Journal Club Helper — PubMed の抄録ページで使えます',
  },

  options: {
    documentTitle: 'Journal Club Helper — 設定',
    tagline:
      '設定と保存データ。このページの内容はすべて、この端末のこのブラウザに保存されています。',

    languageHeading: '言語',
    languageNote:
      'パネル、チェックリスト、出力する要約がこの言語になります。自分で入力した文章は入力したまま、PubMed の論文情報は掲載されたままです。',
    languageLegend: '表示する言語',
    languageAuto: (shown: string) => `ブラウザに合わせる（現在は${shown}で表示）`,
    languageEnglish: 'English',
    languageJapanese: '日本語',
    languageNames: { en: '英語', ja: '日本語' },
    languageSaveError: '言語の設定を保存できませんでした。',

    dataHeading: '保存データ',
    loadError: 'このブラウザから保存データを読み取れませんでした。',
    reading: '保存した吟味を読み込んでいます…',
    countLabel: (_count: number, max: number) => `件を保存済み（上限 ${n(max)} 件）`,
    nothingSaved:
      'まだ何も保存されていません。PubMed の抄録を開き、サイドパネルで吟味を始めると、ここに自動で保存されます。',
    alsoStored: (unreadable: number) =>
      `このバージョンで読み取れない記録も ${n(unreadable)} 件保存されています。上書きせずに残していますが、一覧と書き出しには含まれません。「すべての吟味を削除」では、これらも削除されます。`,
    nearCap: (max: number) =>
      `保存の上限に近づいています。${n(max)} 件を超えると、最後に編集してから最も時間がたった吟味が削除されます。古いものも残したい場合は、バックアップを書き出してください。`,
    mostRecent: '最近の吟味',
    listMeta: (pmid: string, date: string) => `PMID ${pmid} · ${date} に編集`,
    unknownDate: '日付不明',
    andMore: (count: number) => `…ほか ${n(count)} 件`,

    exportHeading: '書き出し',
    exportNote:
      'すべての吟味と利用回数を、1 つの JSON ファイルとしてダウンロードフォルダに保存します。アップロードは一切しません。ファイルはこのページの中で作られ、そのままブラウザに渡されます。',
    exportAll: 'すべて書き出す',
    exported: (count: number) => `${n(count)} 件の吟味をダウンロードフォルダに保存しました。`,
    exportError: 'バックアップファイルを作れませんでした。',

    importHeading: '読み込み',
    importNote: 'すでに保存されているデータをどう扱うかを選んでください。',
    importLegend: 'バックアップを読み込むとき',
    mergeTitle: '統合する（推奨）',
    mergeHint:
      'ここに保存されているものを残したまま、ファイルの吟味を追加します。同じ論文が両方にある場合は、新しい方を残します。',
    replaceTitle: '置き換える',
    replaceHint:
      'ここに保存されている吟味をすべて削除してから、ファイルを読み込みます。ファイルにないものは失われます。利用回数だけのバックアップなら、今の吟味はすべて残ります。',
    countsNote:
      '統合する場合、下の利用回数は大きい方の値を残します。置き換える場合は、ファイルの値になります。',
    chooseFile: 'バックアップファイルを選ぶ…',
    countsRestored: '利用回数を復元しました。今の吟味はそのまま残しています。',
    importSummary: (imported: number, skipped: number, mode: 'merge' | 'replace') => {
      const head =
        mode === 'replace'
          ? `ここに保存されていたものを、ファイルの ${n(imported)} 件の吟味で置き換えました。`
          : `${n(imported)} 件の吟味を読み込みました。`;
      if (skipped === 0) return head;
      const why =
        mode === 'replace'
          ? '読み取れなかったため'
          : 'ここに保存済みのものの方が新しいか、読み取れなかったため';
      return `${head}${n(skipped)} 件は読み込みませんでした（${why}）。`;
    },
    importError:
      'このファイルを読み取れませんでした。この拡張機能で書き出したバックアップを選んでください。',

    deleteHeading: '削除',
    confirmLabel: 'すべての吟味の削除を確認',
    confirmText: (count: number, unreadable: number) =>
      `${recordsPhrase(count, unreadable)}を削除しますか？ データはこの端末のこのブラウザにしかありません。サーバー上のコピーも、復元に使えるアカウントもないため、元に戻せません。あとで必要になる可能性が少しでもあれば、先にバックアップを書き出してください。`,
    cancel: 'キャンセル',
    confirmDelete: 'すべて削除する',
    deleteNote: '保存しているすべての吟味をこのブラウザから削除します。利用回数は残ります。',
    deleteAll: 'すべての吟味を削除',
    deleted: (deleted: number, unreadable: number) =>
      `${recordsPhrase(deleted, unreadable)}を削除しました。下の利用回数は残っています。`,
    deleteError: '吟味を削除できませんでした。',

    usageHeading: '利用回数（この端末だけに保存）',
    usageNote:
      'この数字がブラウザの外に出ることはありません。このバージョンには分析やトラッキングの仕組みが一切なく、このページはネットワーク通信をまったく行いません。送り先のサーバーもありません。デベロッパーツールの「ネットワーク」タブで確かめることもできます。数えているのは、ここであなたが見られるようにするためだけで、拡張機能を削除すると消えます。',
    panelOpens: 'サイドパネルを開いた回数',
    exports: '要約を出力した回数',
    aiRuns: 'AI の実行回数',
    aiNote:
      'このバージョンでは AI の実行回数は 0 のままです。AI の機能は今後のバージョンで追加する予定で、いまインストールされているものには含まれていません。',

    aboutHeading: 'この拡張機能について',
    version: (version: string | null) => (version ? ` — バージョン ${version}` : ' — 開発版'),
    about: (product: string) =>
      `${product} は、抄読会や論文の読み方の学習のための、批判的吟味の学習用ツールです。臨床判断を支援するものではありません。推奨、解釈、臨床上の助言は一切行わず、患者さんについての判断に使ってはいけません。論文の要約も作りません。PICO、研究デザイン、NNT を含む絶対効果、妥当性のチェックリストといった吟味の枠組みを用意し、それをあなたが埋めます。要約に書かれる判断はすべてあなた自身のものです。書いた内容は必ず論文の本文と照らし合わせてください。`,
    notAffiliated: 'NLM / NIH とは関係ありません。',
    privacy: 'プライバシーポリシー',
    report: '不具合の報告・ご意見',
  },
};
