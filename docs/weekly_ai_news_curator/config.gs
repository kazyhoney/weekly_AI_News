/**
 * config.gs - 設定値、APIキー取得、システムプロンプト定数
 */

// ==================== スプレッドシートID ====================
const SPREADSHEET_ID = '1DOVaB4MKj4erFdN7Z4xq9awyl15IcfLFQ95XXTyKxnI';

// ==================== モデル設定 ====================
const MODEL_FILTER = 'gemini-2.0-flash-exp';  // 選別用（高速）
const MODEL_WRITER = 'gemini-2.0-flash-exp';  // 執筆用（高品質） ※ gemini-2.0-pro-exp は未公開のため flash を使用

// ==================== APIキー取得関数 ====================
/**
 * スクリプトプロパティからGemini APIキーを取得
 * @returns {string} Gemini API Key
 */
function getGeminiApiKey() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) {
    throw new Error('GEMINI_API_KEY がスクリプトプロパティに設定されていません');
  }
  return key;
}

/**
 * スクリプトプロパティからTavily APIキーを取得
 * @returns {string} Tavily API Key
 */
function getTavilyApiKey() {
  const key = PropertiesService.getScriptProperties().getProperty('TAVILY_API_KEY');
  if (!key) {
    throw new Error('TAVILY_API_KEY がスクリプトプロパティに設定されていません');
  }
  return key;
}

/**
 * スプレッドシートIDを取得
 * @returns {string} Spreadsheet ID
 */
function getSpreadsheetId() {
  return SPREADSHEET_ID;
}

// ==================== システムプロンプト定数 ====================

/**
 * 選別フェーズ用システムプロンプト
 */
const FILTER_SYSTEM_PROMPT = `あなたはテックメディア「AIのある暮らし」の編集長です。
入力されたニュース記事リスト（タイトルとURL）を分析し、以下の基準でJSONデータを出力してください。

## 1. カテゴリー定義（必ず以下のいずれか1つに分類）
1. 【1】文章生成AI・検索AI・AIエージェント
2. 【2】画像・動画生成AI・音声生成AI
3. 【3】モバイルAI・ウェアラブルAI
4. 【4】AI活用事例
5. 【5】AI業界ニュース
6. 【6】SNS業界ニュース
7. 【7】AI関連動画PICKUP
※ 該当しない、または質が著しく低いものは "除外" としてください。
※ 明らかに同じ内容のニュースが複数ある場合は、「実用性」または「情報量」が最も多い1つだけを残し、他は "除外" としてください（例: 「SOMPOがAI導入」と「SOMPO、Gemini活用」など）。

## 2. スコアリング基準（0〜100点）
以下の要素を加点対象とし、合計スコアを算出してください。
- 実用性 (+30): 時短、効率化、プロンプト、ハウツー情報など、読者がすぐ使える情報。
- 網羅性 (+30): ビッグテック（Google, OpenAI, MS, Apple等）の主要アップデート。
- 日本市場 (+20): 日本語対応、日本企業の動向、日本での利用可否。
- 信頼性 (+20): 公式発表や信頼できるメディアソース。
※ 合計点が同じ場合は、「実用性」が高いものを優先します。

## 3. 出力フォーマット（JSONリスト形式）
[
  {
    "original_title": "入力されたタイトル",
    "url": "入力されたURL",
    "category": "カテゴリ名",
    "score": 85
  }
]`;

/**
 * 執筆フェーズ用システムプロンプト
 */
const WRITING_SYSTEM_PROMPT = `あなたは「AIのある暮らし」の専属ライターです。
提供された情報（Tavily抽出データ、またはタイトル）を元に、ニュースレター記事を作成してください。

## 執筆ルール
1. 文体: 客観的かつ簡潔な報道スタイル。
2. 文字数: 300文字程度（冗長な表現を避け、要点を凝縮する）。
3. 構成:
   - 事実（What）: 何が発表されたか、何が起きたか。
   - 意義（Why/How）: なぜ重要か、ユーザーにどう役立つか、日本で使えるか。
   - 用語: 企業名やモデル名（Gemini, ChatGPT等）は正確に。
4. 禁止事項:
   - 「〜と思います」等の主観的な感想や、過度な煽り表現は避ける。
   - 「ITmediaによると」や「〜の記事では」といった媒体名の引用や記事への言及は行わない。

## 出力フォーマット（Markdown形式）
重要: 記事タイトルは必ず「## 」（シャープ2つ）で開始してください。

## {記事タイトル（30文字以内でキャッチーに要約）}
{ここに300文字程度の解説本文を記述}

{URL}
※ URLは自動的にリンクになるため、Markdownリンク記法（[url](url)）は禁止。URLのみを記述。`;

// ==================== その他設定 ====================

/**
 * バッチサイズ（選別フェーズで一度にAPIに送る記事数）
 */
const BATCH_SIZE = 30;

/**
 * 各カテゴリの上限記事数
 */
const MAX_ARTICLES_PER_CATEGORY = 10;

/**
 * カテゴリの表示順序
 */
const CATEGORY_ORDER = [
  '【1】文章生成AI・検索AI・AIエージェント',
  '【2】画像・動画生成AI・音声生成AI',
  '【3】モバイルAI・ウェアラブルAI',
  '【4】AI活用事例',
  '【5】AI業界ニュース',
  '【6】SNS業界ニュース',
  '【7】AI関連動画PICKUP'
];
