/**
 * 週刊AIニュースキュレーター（バッチ処理対応版）
 * 
 * 自動バッチ処理により、GAS実行時間制限(6分)とAPIレート制限を回避
 * 5分経過で自動中断し、2分後にトリガーで続きを実行
 * 
 * 実行手順:
 * 1. スクリプトプロパティに GEMINI_API_KEY と TAVILY_API_KEY を設定
 * 2. main() 関数を実行（あとは自動で完了まで進む）
 */

// =====================================================================
// 設定値
// =====================================================================

const SPREADSHEET_ID = '1DOVaB4MKj4erFdN7Z4xq9awyl15IcfLFQ95XXTyKxnI';
const TEMP_SHEET_NAME = '_curator_temp';  // 中間データ保存用シート
const MODEL_FILTER = 'gemini-2.0-flash-exp';
const MODEL_WRITER = 'gemini-2.0-flash-exp';
const BATCH_SIZE = 30;
const MAX_ARTICLES_PER_CATEGORY = 10;
const MAX_EXECUTION_TIME = 5 * 60 * 1000;  // 5分（1分の余裕を持つ）
const CONTINUATION_DELAY = 2;  // 分後に再開
const API_WAIT_TIME = 7000;  // 7秒（10リクエスト/分を守る）

const CATEGORY_ORDER = [
  '【1】文章生成AI・検索AI・AIエージェント',
  '【2】画像・動画生成AI・音声生成AI',
  '【3】モバイルAI・ウェアラブルAI',
  '【4】AI活用事例',
  '【5】AI業界ニュース',
  '【6】SNS業界ニュース',
  '【7】AI関連動画PICKUP'
];

// =====================================================================
// システムプロンプト
// =====================================================================

const FILTER_SYSTEM_PROMPT = `あなたは週刊ニュースレター「AIのある暮らし」の編集長です。
「しごとや暮らし」に役立つ生成AI情報を厳選し、読者に価値ある情報を届けることがミッションです。

入力されたニュース記事リスト（タイトルとURL）を分析し、以下の基準でJSONデータを出力してください。

## 1. カテゴリー定義（必ず以下のいずれか1つに分類）

### 1-1. 【1】文章生成AI・検索AI・AIエージェント
- 対象: ChatGPT, GPT-5, Gemini, Claude, Copilot, Perplexity, Grok, DeepSeek, Manus AI, NotebookLM
- 内容: 新機能リリース、アップデート、使い方、プロンプト術、比較記事
- キーワード例: 新機能、アップデート、使い方、プロンプト、エージェント、RAG

### 1-2. 【2】画像・動画生成AI・音声生成AI
- 対象: Midjourney, DALL-E, Stable Diffusion, Adobe Firefly, Sora, Runway, Kling, Pika, Veo, ElevenLabs
- 内容: 新モデル発表、生成技術の進化、クリエイティブ活用事例
- キーワード例: 画像生成、動画生成、音声合成、テキスト読み上げ

### 1-3. 【3】モバイルAI・ウェアラブルAI
- 対象: iPhone (Siri/Apple Intelligence), Pixel, Galaxy AI, スマートグラス (Meta Ray-Ban, Apple Vision Pro)
- 内容: スマホ・ウェアラブルへのAI搭載、オンデバイスAI
- キーワード例: Apple Intelligence, Galaxy AI, スマートグラス, ウェアラブル

### 1-4. 【4】AI活用事例
- 対象: 企業・自治体・個人での導入事例、業務効率化、時短テクニック
- 内容: 「○○時間削減」「生産性○％向上」など具体的成果のある記事を優先
- キーワード例: 導入事例, 活用事例, 時短, 効率化, 業務改善, DX

### 1-5. 【5】AI業界ニュース
- 対象: 資金調達, M&A, 業務提携, 経営動向, 著作権問題, 法規制, NVIDIA, ソフトバンク
- 内容: AI企業・半導体企業の動向、AIに関する法律・規制
- キーワード例: 資金調達, 買収, 提携, 規制, 著作権, GPU, 半導体

### 1-6. 【6】SNS業界ニュース
- 対象: YouTube, TikTok, X (Twitter), Instagram, Threads
- 内容: SNSプラットフォームのAI機能追加、アルゴリズム変更、市場動向
- キーワード例: アルゴリズム, 収益化, クリエイター, AI機能

### 1-7. 【7】AI関連動画PICKUP
- 対象: YouTubeで公開されたAI関連の対談・解説・ニュース番組
- 優先チャンネル: PIVOT, NewsPicks, テレ東BIZ, 日テレNEWS, TBS, 落合陽一
- 内容: 著名人によるAI解説、専門家対談、ニュース番組でのAI特集

### 除外対象
以下に該当するものは「除外」としてください:
- セール、キャンペーン、福袋など販促情報
- 芸能、ゴシップ、スポーツ（AI活用以外）
- 占い、運勢、心理テスト
- 逮捕、事故、事件報道
- 仮想通貨・暗号資産（AI関連でない場合）
- 古い情報のまとめ直し記事
※ 明らかに同じ内容のニュースが複数ある場合は、「実用性」または「情報量」が最も多い1つだけを残し、他は "除外" としてください（例: 「SOMPOがAI導入」と「SOMPO、Gemini活用」など）。

## 2. スコアリング基準（0〜100点）

### 実用性 (+35点)
読者がすぐ使える情報か？
- 具体的な使い方、プロンプト、ハウツーが含まれている (+35)
- 「○○時間削減」「生産性○％向上」など数値がある (+30)
- 新機能の紹介で活用イメージが湧く (+25)
- 一般的なニュースで実用性は低い (+10)

### 網羅性 (+30点)
重要なアップデートを逃さないために
- ビッグテック（Google, OpenAI, Microsoft, Apple, Meta）の公式発表 (+30)
- 主要AIツールのメジャーアップデート (+25)
- 新モデル・新サービスの発表 (+20)
- 業界の重要な動き (+15)

### 日本市場関連 (+20点)
日本の読者に特に価値があるか？
- 日本語対応開始、日本でのサービス提供開始 (+20)
- 日本企業の取り組み（ソフトバンク、NTT、楽天、note等）(+18)
- 日本の法規制・著作権関連 (+15)
- 海外ニュースだが日本でも使える (+10)

### 信頼性 (+15点)
情報源の信頼度
- 公式ブログ、プレスリリース (+15)
- ITmedia, CNET, Impress, 日経などの大手メディア (+12)
- TechCrunch, GIGAZINE, Ledge.aiなどのテック専門メディア (+10)
- 個人ブログ、不明なソース (+3)

## 3. 出力フォーマット（JSONリスト形式）
[
  {"original_title": "入力されたタイトル", "url": "入力されたURL", "category": "カテゴリ名", "score": 85}
]

必ず有効なJSON配列として出力してください。`;


const WRITING_SYSTEM_PROMPT = `あなたは「AIのある暮らし」の専属ライターです。
提供された情報を元に、ニュースレター記事を作成してください。

## 執筆ルール
1. 文体: 客観的かつ簡潔な報道スタイル。
2. 文字数: 300文字程度。
3. 構成: 事実（What）→ 意義（Why/How）
4. 禁止:
   - 主観的な感想や過度な煽り表現
   - 「ITmediaによると」等の媒体名引用は禁止

## 出力フォーマット
## {記事タイトル（30文字以内）}
{300文字程度の解説本文}

{URL}
※ URLは自動的にリンクになるため、Markdownリンク記法（[url](url)）は禁止。URLのみを記述。`;

// =====================================================================
// APIキー取得関数
// =====================================================================

function getGeminiApiKey() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY が未設定');
  return key;
}

function getTavilyApiKey() {
  const key = PropertiesService.getScriptProperties().getProperty('TAVILY_API_KEY');
  if (!key) throw new Error('TAVILY_API_KEY が未設定');
  return key;
}

// =====================================================================
// 中間データ管理（スプレッドシートに保存）
// =====================================================================

function getTempSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(TEMP_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(TEMP_SHEET_NAME);
  }
  return sheet;
}

function saveProgress(phase, articles, currentIndex) {
  const sheet = getTempSheet();
  sheet.clear();
  
  // rawContentを除外して保存（50,000文字制限対策）
  const articlesToSave = articles.map(a => ({
    original_title: a.original_title,
    title: a.title,
    url: a.url,
    category: a.category,
    displayCategory: a.displayCategory,
    score: a.score,
    generatedContent: a.generatedContent || null,
    // rawContentは保存しない（容量節約のため）
    hasRawContent: a.rawContent !== undefined
  }));
  
  sheet.getRange('A1').setValue(JSON.stringify({
    phase: phase,
    currentIndex: currentIndex,
    articles: articlesToSave,
    updatedAt: new Date().toISOString()
  }));
  console.log(`進捗保存: phase=${phase}, index=${currentIndex}/${articles.length}`);
}

function loadProgress() {
  const sheet = getTempSheet();
  const data = sheet.getRange('A1').getValue();
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

function clearProgress() {
  const sheet = getTempSheet();
  sheet.clear();
  console.log('進捗データをクリア');
}

/**
 * スコアリング結果を専用シートに保存
 * @param {Array} articles - 選別済み記事配列
 */
function saveScoringLog(articles) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheetName = `_scoring_${getTodayString()}`;
  
  // 既存シートがあれば削除
  let sheet = ss.getSheetByName(sheetName);
  if (sheet) ss.deleteSheet(sheet);
  
  // 新規シート作成
  sheet = ss.insertSheet(sheetName);
  
  // ヘッダー
  sheet.appendRow(['スコア', 'カテゴリ', 'タイトル', 'URL']);
  sheet.getRange('A1:D1').setFontWeight('bold').setBackground('#f3f3f3');
  
  // データ（スコア降順でソート）
  const sorted = [...articles].sort((a, b) => (b.score || 0) - (a.score || 0));
  sorted.forEach(a => {
    sheet.appendRow([
      a.score || 0,
      a.displayCategory || a.category || '',
      a.original_title || a.title || '',
      a.url || ''
    ]);
  });
  
  // 列幅調整
  sheet.setColumnWidth(1, 60);   // スコア
  sheet.setColumnWidth(2, 200);  // カテゴリ
  sheet.setColumnWidth(3, 400);  // タイトル
  sheet.setColumnWidth(4, 300);  // URL
  
  console.log(`スコアログ保存: ${sheetName} に ${articles.length} 件`);
}

// =====================================================================
// トリガー管理
// =====================================================================

function scheduleContinuation() {
  // 既存のトリガーを削除
  cleanupTriggers();
  
  // 2分後に再開
  ScriptApp.newTrigger('continueProcess')
    .timeBased()
    .after(CONTINUATION_DELAY * 60 * 1000)
    .create();
  console.log(`${CONTINUATION_DELAY}分後に自動再開をスケジュール`);
}

function cleanupTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'continueProcess') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

// =====================================================================
// ユーティリティ関数
// =====================================================================

function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

function groupByCategory(articles) {
  const grouped = {};
  articles.forEach(article => {
    const category = article.category;
    if (category === '除外' || !category) return;
    if (!grouped[category]) grouped[category] = [];
    grouped[category].push(article);
  });
  Object.keys(grouped).forEach(category => {
    grouped[category].sort((a, b) => (b.score || 0) - (a.score || 0));
  });
  return grouped;
}

function limitPerCategory(groupedArticles, limit) {
  const limited = {};
  Object.keys(groupedArticles).forEach(category => {
    limited[category] = groupedArticles[category].slice(0, limit);
  });
  return limited;
}

function getTodayString() {
  return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd');
}

function deduplicateByUrl(articles) {
  const seen = new Set();
  return articles.filter(article => {
    if (seen.has(article.url)) return false;
    seen.add(article.url);
    return true;
  });
}

function flattenByOrder(groupedArticles) {
  const result = [];
  CATEGORY_ORDER.forEach(category => {
    if (groupedArticles[category] && groupedArticles[category].length > 0) {
      groupedArticles[category].forEach(article => {
        result.push({ ...article, displayCategory: category });
      });
    }
  });
  return result;
}

function generateMarkdownDocument(articles) {
  const today = new Date();
  
  // 1. トップニュースのタイトルを生成
  // スコア順にソートして上位5件を取得
  const topArticles = [...articles].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5);
  const headlineTitles = topArticles.map(a => {
    // generatedContentからタイトル部分（## の後）を抽出
    const match = (a.generatedContent || '').match(/^##\s+(.+)$/m);
    return match ? match[1].trim() : (a.original_title || a.title);
  });
  
  // 日付サフィックスの生成
  const todayStr = Utilities.formatDate(today, 'Asia/Tokyo', 'yyyy年M月d日');
  const headline = headlineTitles.join('/') + `【週刊AIのニュース ${todayStr}号】`;

  // 2. 挨拶文の生成
  const pastDate = new Date(today);
  pastDate.setDate(today.getDate() - 7);
  const dateStr = Utilities.formatDate(pastDate, 'Asia/Tokyo', 'M月d日') + '〜' + Utilities.formatDate(today, 'Asia/Tokyo', 'M月d日');

  let markdown = `# ${headline}\n\n` +
                 'こんにちは。AIのある暮らしです。\n\n' +
                 `${dateStr}の「週刊AIのニュース」をお届けします。\n\n` +
                 'みなさまのAI情報収集にご活用ください。\n\n';

  let currentCategory = '';
  articles.forEach(article => {
    if (article.displayCategory !== currentCategory) {
      currentCategory = article.displayCategory;
      markdown += `\n# ${currentCategory}\n\n`;
    }
    let content = article.generatedContent || '';
    // URL二重記載の修正: [url](url) -> url
    content = content.replace(/\[(http[^\]]+)\]\(\1\)/g, '$1');
    markdown += content + '\n\n';
  });

  // 3. フッター（締めの挨拶）
  markdown += '最後まで読んでいただき、ありがとうございました！AIのある暮らしを楽しんでいきましょう！\n\n' +
              'また今後もしごとや暮らしに役立つAI情報を発信していく予定ですので、アカウントのフォローをお願いいたします。\n\n' +
              'それではまた次の投稿でお会いしましょう！ https://note.com/ainoarukurashi';

  return markdown.trim();
}

// =====================================================================
// API関数
// =====================================================================

function callGeminiForFiltering(articles, model) {
  const apiKey = getGeminiApiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const inputText = articles.map((a, i) => `${i + 1}. タイトル: ${a.title}\n   URL: ${a.url}`).join('\n\n');

  const payload = {
    contents: [{ role: 'user', parts: [{ text: inputText }] }],
    systemInstruction: { parts: [{ text: FILTER_SYSTEM_PROMPT }] },
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify(payload), muteHttpExceptions: true
    });
    if (response.getResponseCode() !== 200) {
      console.error(`Gemini Filter Error: ${response.getResponseCode()}`);
      return [];
    }
    const json = JSON.parse(response.getContentText());
    return JSON.parse(json.candidates?.[0]?.content?.parts?.[0]?.text || '[]');
  } catch (e) {
    console.error(`Gemini Filter Exception: ${e}`);
    return [];
  }
}

function callGeminiForWriting(title, url, content, model) {
  const apiKey = getGeminiApiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  let userPrompt = `タイトル: ${title}\nURL: ${url}\n`;
  if (content && content.length > 0) {
    userPrompt += `\n本文:\n${content.substring(0, 5000)}`;
  } else {
    userPrompt += `\n※ 本文取得失敗。タイトルから推測して記事を作成。`;
  }

  const payload = {
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    systemInstruction: { parts: [{ text: WRITING_SYSTEM_PROMPT }] },
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify(payload), muteHttpExceptions: true
    });
    if (response.getResponseCode() !== 200) {
      console.error(`Gemini Write Error: ${response.getResponseCode()}`);
      return `## ${title}\n\n記事生成失敗\n\n(${url})`;
    }
    const json = JSON.parse(response.getContentText());
    return json.candidates?.[0]?.content?.parts?.[0]?.text || `## ${title}\n\n記事生成失敗\n\n(${url})`;
  } catch (e) {
    console.error(`Gemini Write Exception: ${e}`);
    return `## ${title}\n\n記事生成失敗\n\n(${url})`;
  }
}

function callTavilyExtract(url) {
  const apiKey = getTavilyApiKey();
  try {
    const response = UrlFetchApp.fetch('https://api.tavily.com/extract', {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ api_key: apiKey, urls: [url], include_images: false }),
      muteHttpExceptions: true
    });
    if (response.getResponseCode() !== 200) return { success: false, content: '' };
    const json = JSON.parse(response.getContentText());
    if (json.results && json.results.length > 0) {
      return { success: true, content: json.results[0].raw_content || '' };
    }
    return { success: false, content: '' };
  } catch (e) {
    return { success: false, content: '' };
  }
}

// =====================================================================
// メイン処理（バッチ対応）
// =====================================================================

/**
 * メイン実行関数（初回実行用）
 */
function main() {
  console.log('=== 週刊AIニュースキュレーター 開始 ===');
  
  // 既存の進捗があれば続きから
  const progress = loadProgress();
  if (progress) {
    console.log(`既存の進捗を検出: phase=${progress.phase}, index=${progress.currentIndex}`);
    continueProcess();
    return;
  }
  
  // Step 1: データ取得
  console.log('[Step 1] スプレッドシートからデータ取得...');
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) { console.log('データなし'); return; }
  
  const data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  const articles = data.filter(row => row[2] && row[4]).map(row => ({
    title: String(row[2]).trim(),
    url: String(row[4]).trim(),
    category: String(row[6]).trim()
  }));
  console.log(`  → ${articles.length}件取得`);
  
  // Step 2: 選別
  console.log('[Step 2] AIによる選別...');
  const batches = chunkArray(articles, BATCH_SIZE);
  let allResults = [];
  batches.forEach((batch, i) => {
    console.log(`  バッチ ${i + 1}/${batches.length}`);
    const results = callGeminiForFiltering(batch, MODEL_FILTER);
    if (results.length > 0) allResults = allResults.concat(results);
    Utilities.sleep(7000);
  });
  
  allResults = deduplicateByUrl(allResults);
  const grouped = groupByCategory(allResults);
  const limited = limitPerCategory(grouped, MAX_ARTICLES_PER_CATEGORY);
  const filtered = flattenByOrder(limited);
  console.log(`  → 選別完了: ${filtered.length}件`);
  
  // スコアリング結果をシートに保存
  saveScoringLog(filtered);
  
  // Step 3: 進捗保存して一旦終了、トリガーで執筆フェーズへ
  console.log('[Step 3] 選別完了。執筆フェーズを2分後に開始...');
  saveProgress('enrich_write', filtered, 0);
  scheduleContinuation();
  console.log('=== 選別フェーズ完了。2分後に執筆フェーズが自動開始されます ===');
}

/**
 * 続き実行関数（トリガーから呼ばれる）
 */
function continueProcess() {
  const startTime = new Date().getTime();
  const progress = loadProgress();
  
  if (!progress) {
    console.log('進捗データなし。終了');
    cleanupTriggers();
    return;
  }
  
  const { phase, articles, currentIndex } = progress;
  console.log(`=== 再開: phase=${phase}, ${currentIndex}/${articles.length} ===`);
  
  let idx = currentIndex;
  let successCount = 0, failCount = 0;
  
  while (idx < articles.length) {
    // 時間チェック
    if (new Date().getTime() - startTime > MAX_EXECUTION_TIME) {
      console.log(`⏱ 5分経過。${idx}/${articles.length}件完了。続きをスケジュール`);
      saveProgress(phase, articles, idx);
      scheduleContinuation();
      return;
    }
    
    const article = articles[idx];
    const title = article.original_title || article.title;
    console.log(`  [${idx + 1}/${articles.length}] ${title}`);
    
    // 本文未取得なら取得
    if (article.rawContent === undefined) {
      const result = callTavilyExtract(article.url);
      article.rawContent = result.content;
      result.success ? successCount++ : failCount++;
    }
    
    // 執筆未完了なら執筆
    if (!article.generatedContent) {
      article.generatedContent = callGeminiForWriting(title, article.url, article.rawContent || '', MODEL_WRITER);
    }
    
    // 進捗保存（10件ごと）
    if ((idx + 1) % 10 === 0) {
      saveProgress(phase, articles, idx + 1);
    }
    
    idx++;
    Utilities.sleep(API_WAIT_TIME);
  }
  
  // 完了！
  console.log('=== 全件処理完了！ドキュメント出力 ===');
  const markdown = generateMarkdownDocument(articles);
  const docName = `週刊AIニュース_${getTodayString()}`;
  const doc = DocumentApp.create(docName);
  doc.getBody().setText(markdown);
  doc.saveAndClose();
  console.log(`✅ 完了: ${doc.getUrl()}`);
  
  clearProgress();
  cleanupTriggers();
}

/**
 * 強制リセット（トラブル時用）
 */
function resetAll() {
  clearProgress();
  cleanupTriggers();
  console.log('リセット完了');
}

/**
 * 実行トリガーの設定
 * 毎週金曜日の13時に `main` 関数を実行するトリガーを作成します。
 * (既存の `main` トリガーは削除されます)
 */
function setupWeeklyTrigger() {
  const functionName = 'main';
  
  // 既存の同名トリガーを削除
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === functionName) {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // 新しいトリガーを作成（毎週金曜日 13時）
  ScriptApp.newTrigger(functionName)
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.FRIDAY)
    .atHour(13)
    .create();

  console.log(`✅ トリガー設定完了: 毎週金曜日 13時〜14時に ${functionName} を実行`);
}

/**
 * スプレッドシート読み込み時にメニューを追加
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('AIニュース執筆')
    .addItem('今すぐ執筆実行 (main)', 'main')
    .addSeparator()
    .addItem('自動実行トリガー設定 (毎週金曜13時)', 'setupWeeklyTrigger')
    .addToUi();
}
