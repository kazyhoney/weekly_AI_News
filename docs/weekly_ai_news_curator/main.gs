/**
 * main.gs - メイン処理フロー
 * 
 * 実行手順:
 * 1. スクリプトプロパティに GEMINI_API_KEY と TAVILY_API_KEY を設定
 * 2. main() 関数を実行
 */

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

/**
 * メイン実行関数
 * データ取得 → 選別 → 調査 → 執筆 → 出力 を順次実行
 */
function main() {
  console.log('=== 週刊AIニュースキュレーター 開始 ===');
  const startTime = new Date();

  try {
    // ==================== (2) データ取得 ====================
    console.log('[Step 1/5] スプレッドシートからデータ取得中...');
    const articles = fetchArticlesFromSheet();
    console.log(`  → ${articles.length}件の記事を取得`);

    if (articles.length === 0) {
      console.log('取得した記事がありません。処理を終了します。');
      return;
    }

    // ==================== (3) 選別フェーズ ====================
    console.log('[Step 2/5] AIによる選別フェーズ開始...');
    const filteredArticles = filterArticles(articles);
    console.log(`  → 選別完了: ${filteredArticles.length}件`);

    if (filteredArticles.length === 0) {
      console.log('選別後の記事がありません。処理を終了します。');
      return;
    }

    // ==================== (4) 調査フェーズ ====================
    console.log('[Step 3/5] Tavily APIによる本文取得開始...');
    const enrichedArticles = enrichArticlesWithContent(filteredArticles);
    console.log(`  → 本文取得完了`);

    // ==================== (5) 執筆フェーズ ====================
    console.log('[Step 4/5] AI執筆フェーズ開始...');
    const writtenArticles = writeArticles(enrichedArticles);
    console.log(`  → 執筆完了: ${writtenArticles.length}件`);

    // ==================== (6) 出力フェーズ ====================
    console.log('[Step 5/5] Googleドキュメント出力中...');
    const docUrl = outputToGoogleDoc(writtenArticles);
    console.log(`  → ドキュメント作成完了: ${docUrl}`);

    const endTime = new Date();
    const duration = (endTime - startTime) / 1000 / 60;
    console.log(`=== 処理完了 (所要時間: ${duration.toFixed(1)}分) ===`);

  } catch (e) {
    console.error(`エラーが発生しました: ${e.toString()}`);
    console.error(e.stack);
  }
}

/**
 * スプレッドシートから記事データを取得
 * @returns {Array} 記事配列 [{title, url, category}, ...]
 */
function fetchArticlesFromSheet() {
  const ss = SpreadsheetApp.openById(getSpreadsheetId());
  const sheet = ss.getSheets()[0];  // 一番左のシート

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  // A列〜G列のデータを一括取得（ヘッダー除く）
  const data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();

  const articles = data
    .filter(row => row[2] && row[4])  // タイトルとURLが必須
    .map(row => ({
      title: String(row[2]).trim(),      // C列: タイトル
      url: String(row[4]).trim(),        // E列: URL
      category: String(row[6]).trim()    // G列: カテゴリ
    }));

  return articles;
}

/**
 * 選別フェーズ: 記事をバッチ処理でフィルタリング
 * @param {Array} articles - 全記事配列
 * @returns {Array} 選別済み記事配列
 */
function filterArticles(articles) {
  // バッチに分割
  const batches = chunkArray(articles, BATCH_SIZE);
  console.log(`  バッチ数: ${batches.length}`);

  let allResults = [];

  batches.forEach((batch, index) => {
    console.log(`  バッチ ${index + 1}/${batches.length} 処理中...`);
    
    const results = callGeminiForFiltering(batch, MODEL_FILTER);
    
    if (results && results.length > 0) {
      allResults = allResults.concat(results);
    }
    
    // API制限対策
    Utilities.sleep(1000);
  });

  // URL重複除去
  allResults = deduplicateByUrl(allResults);

  // カテゴリ別にグループ化
  const grouped = groupByCategory(allResults);

  // 各カテゴリ上位10件に絞り込み
  const limited = limitPerCategory(grouped, MAX_ARTICLES_PER_CATEGORY);

  // フラット化して返す
  return flattenByOrder(limited);
}

/**
 * 調査フェーズ: Tavily APIで本文を取得
 * @param {Array} articles - 選別済み記事配列
 * @returns {Array} 本文付き記事配列
 */
function enrichArticlesWithContent(articles) {
  const enriched = [];
  let successCount = 0;
  let failCount = 0;

  articles.forEach((article, index) => {
    console.log(`  [${index + 1}/${articles.length}] ${article.original_title || article.title}`);
    
    const result = callTavilyExtract(article.url);
    
    enriched.push({
      ...article,
      rawContent: result.content
    });

    if (result.success) {
      successCount++;
    } else {
      failCount++;
    }

    // API制限対策
    Utilities.sleep(1000);
  });

  console.log(`  → 本文取得成功: ${successCount}件, 失敗: ${failCount}件`);
  return enriched;
}

/**
 * 執筆フェーズ: 各記事をGeminiで執筆
 * @param {Array} articles - 本文付き記事配列
 * @returns {Array} 生成コンテンツ付き記事配列
 */
function writeArticles(articles) {
  const written = [];

  articles.forEach((article, index) => {
    const title = article.original_title || article.title;
    console.log(`  [${index + 1}/${articles.length}] 執筆中: ${title}`);

    const generatedContent = callGeminiForWriting(
      title,
      article.url,
      article.rawContent || '',
      MODEL_WRITER
    );

    written.push({
      ...article,
      generatedContent: generatedContent
    });

    // API制限対策
    Utilities.sleep(1500);
  });

  return written;
}

/**
 * 出力フェーズ: Googleドキュメントを作成
 * @param {Array} articles - 執筆済み記事配列
 * @returns {string} 作成したドキュメントのURL
 */
function outputToGoogleDoc(articles) {
  // Markdownテキストを生成
  const markdown = generateMarkdownDocument(articles);

  // ドキュメント名
  const docName = `週刊AIニュース_${getTodayString()}`;

  // Googleドキュメントを新規作成
  const doc = DocumentApp.create(docName);
  const body = doc.getBody();

  // Markdownテキストを書き込み
  body.setText(markdown);

  // 保存して閉じる
  doc.saveAndClose();

  return doc.getUrl();
}

/**
 * テスト用: 選別フェーズのみ実行
 */
function testFilterOnly() {
  console.log('=== 選別フェーズ テスト ===');
  
  const articles = fetchArticlesFromSheet();
  console.log(`取得した記事: ${articles.length}件`);
  
  const filtered = filterArticles(articles);
  console.log(`選別後: ${filtered.length}件`);
  
  filtered.forEach(a => {
    console.log(`[${a.displayCategory}] Score:${a.score} - ${a.original_title}`);
  });
}

/**
 * テスト用: Tavily API単体テスト
 */
function testTavilyExtract() {
  const testUrl = 'https://www.itmedia.co.jp/news/';
  console.log(`Testing Tavily Extract for: ${testUrl}`);
  
  const result = callTavilyExtract(testUrl);
  console.log(`Success: ${result.success}`);
  console.log(`Content length: ${result.content.length}`);
  console.log(`Content preview: ${result.content.substring(0, 500)}`);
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
