/**
 * Google Apps Script for Weekly AI News Collection
 * 
 * 1. 毎週金曜日12時に新しいシートを作成 (createWeeklySheet)
 * 2. 毎日12時にニュースを取得してシートに追加 (fetchAndAppendNews)
 */

// 設定
const LIST_SPREADSHEET_ID = '1DOVaB4MKj4erFdN7Z4xq9awyl15IcfLFQ95XXTyKxnI'; // ユーザー提供のID
const IGNORE_KEYWORDS = [
  // エンタメ・芸能系
  "グラビア", "アイドル", "写真集", "美人", "可愛すぎ",
  // 事件・事故系
  "容疑者", "逮捕", "送検", "殺害", "遺体", "出没", "事故",
  // スポーツ・速報系
  "速報", "優勝", "敗れる", "試合", "監督",
  // 占い・運勢系
  "占い", "運勢", "双子座", "星占い", "性格診断", "心理テスト",
  // セール・販促系
  "福袋", "初売り", "セール", "バーゲン", "OFF", "クーポン", "一括0円", "実質0円", "最安値",
  // 人名の「愛」関連（誤検知防止）
  "前田愛", "杉山愛", "はるな愛", "大塚愛", "加護亜依",
  // 恋愛・ゴシップ系
  "熱愛", "破局", "復縁", "愛人",
  // 一般的な「愛」を含む語（AI検索ノイズ）
  "愛犬", "愛猫", "愛車", "愛用", "愛着", "溺愛", "激愛", "家族愛", "夫婦愛", "純愛",
  // TV番組系
  "傑作選", "名場面", "再放送", "見逃し配信", "ネタバレ", "あらすじ",
  // 仮想通貨系（ノイズ除去）
  "イーサリアム", "ビットコイン", "ステーブルコイン", "仮想通貨"
];
const IGNORE_SOURCES = [
  "ｄメニューニュース", "MSN", "au Webポータル", "ナタリー", "매일경제", "株式会社SHIFT AI", "リセマム",
  "ライブドアニュース", "マイナビニュース", "ニコニコニュース", "スポニチ Sponichi Annex", "VOI.id",
  "Vietnam.vn", "Việt Báo", "Togetter", "TIKR.com", "The National Law Review", "The Japan Times Alpha Online",
  "thainow.jp", "Sustainable Japan", "RBB TODAY", "PR TIMES", "portalcripto.com.br", "newspicks.com",
  "Mix Vale", "jetstream.blog", "ig.com", "IBM", "HelenTech", "fujitv.co.jp", "footboom1.com",
  "Excite エキサイト", "ENCOUNT", "Cryptopolitan", "Chosunbiz", "biggo.jp", "Ameba News [アメーバニュース]", "ABEMA TIMES",
  "Yahoo!ニュース", "Yahoo!ファイナンス",
  "Sortir à Paris", "Пепелац Ньюс", "Investing.com - FX | 株式市場 | ファイナンス | 金融ニュース", "山陽新聞", "かぶたん", "벤처스퀘어", "まぐまぐ", "ニフティニュース", "note", "VOCO News", "innovaTopiaフーズチャネル", "神戸ジャーナル",
  "モデルプレス", "동아일보", "ニッチなPCゲーマーの環境構築Z", "人民網日本語版", "99Bitcoins", "Smart Watch Life", "サードニュース", "福島民報社", "選挙ドットコム", "full-count.jp",
  "スポーツナビ", "mdn.co.jp", "AFPBB News", "آي-فون إسلام"
];

// 制限をかけない重要キーワード
const PRIORITY_QUERIES = ["ChatGPT", "Gemini", "NotebookLM"];

// 検索クエリとカテゴリのマッピング
const SEARCH_QUERIES = [
  { query: "ChatGPT", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Copilot", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Gemini", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Claude", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Mistral AI", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Perplexity", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Grok", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Apple Intelligence", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Google AI", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "OpenAI", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Genspark", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Windsurf", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Felo AI", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "Manus AI", category: "【1】文章生成AI・検索AI・AIエージェント" },
  { query: "DeepSeek", category: "【1】文章生成AI・検索AI・AIエージェント" },

  { query: "Midjourney", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Stable Diffusion", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Adobe Firefly", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Runway Gen-3", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Sora AI", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Kling AI", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "ElevenLabs", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Luma Dream Machine", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "Pika AI", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "画像生成AI", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "動画生成AI", category: "【2】画像・動画生成AI・音声生成AI" },
  { query: "音声生成AI", category: "【2】画像・動画生成AI・音声生成AI" },

  { query: "iPhone AI", category: "【3】モバイルAI・ウェアラブルAI" },
  { query: "Pixel AI", category: "【3】モバイルAI・ウェアラブルAI" },
  { query: "Samsung AI", category: "【3】モバイルAI・ウェアラブルAI" },
  { query: "スマートグラス AI", category: "【3】モバイルAI・ウェアラブルAI" },
  { query: "ウェアラブル AI", category: "【3】モバイルAI・ウェアラブルAI" },
  { query: "Siri AI", category: "【3】モバイルAI・ウェアラブルAI" },

  { query: "AI 活用事例", category: "【4】AI活用事例" },
  { query: "AI 業務効率化", category: "【4】AI活用事例" },
  { query: "AI 導入事例", category: "【4】AI活用事例" },
  { query: "プロンプト 活用", category: "【4】AI活用事例" },
  { query: "NotebookLM", category: "【4】AI活用事例" },

  { query: "AI 業界", category: "【5】AI業界ニュース" },
  { query: "生成AI 規制", category: "【5】AI業界ニュース" },
  { query: "NVIDIA", category: "【5】AI業界ニュース" },
  { query: "Softbank AI", category: "【5】AI業界ニュース" },
  { query: "サム・アルトマン", category: "【5】AI業界ニュース" },
  { query: "AI 著作権", category: "【5】AI業界ニュース" },

  { query: "YouTube AI", category: "【6】SNS業界ニュース" },
  { query: "TikTok AI", category: "【6】SNS業界ニュース" },
  { query: "Instagram AI", category: "【6】SNS業界ニュース" },
  { query: "X AI", category: "【6】SNS業界ニュース" },
  { query: "SNS アルゴリズム", category: "【6】SNS業界ニュース" },
];

// YouTube チャンネルID指定（【7】AI関連動画PICKUP用）
const YOUTUBE_CHANNELS = [
  { name: 'PIVOT 公式チャンネル', channelId: 'UC8yHePe_RgUBE-waRWy6olw' },
  { name: 'NewsPicks', channelId: 'UCfTnJmRQP79C4y_BMF_XrlA' },
  { name: 'テレ東BIZ', channelId: 'UCkKVQ_GNjd8FbAuT6xDcWgg' },
  { name: 'ReHacK / リハック', channelId: 'UCG_oqDSlIYEspNpd2H4zWhw' },
  { name: '5年後の世界', channelId: 'UC0FkyfBoJXIIuQeZ9iurwNQ' },
  { name: '佐藤航陽の宇宙会議', channelId: 'UC3GpbpDEr8mp3ZZ8DDO65fg' },
  { name: '安野貴博の自由研究', channelId: 'UCiMwbmcCSMORJ-85XWhStBw' },
  { name: 'TBS CROSS DIG with Bloomberg', channelId: 'UCeCmAYh1ylwIsgGrmqaklzg' },
  { name: 'GLOBIS学び放題×知見録', channelId: 'UCoorcrpmcdrB6F7GsBZVX0A' },
  { name: '中島聡のLife is Beautiful', channelId: 'UCtjRA-7EuBmyWMyty1HZAPQ' },
  { name: 'TOKYO FM', channelId: 'UCX2U51zPg3DMJRdDX0bF5Xw' },
  { name: 'MAKE IT NEXT', channelId: 'UCsMeeVWUEhCvU-IvFhwIZUw' },
  { name: 'TECH WORLD', channelId: 'UCISDrqLMNq3w9AZ4otdoRuA' },
];

// AI関連動画のフィルタ用キーワード
const AI_VIDEO_KEYWORDS = [
  'AI', '人工知能', 'ChatGPT', 'Gemini', 'Claude', 'OpenAI', 'Google AI',
  '生成AI', 'LLM', '大規模言語モデル', 'AGI', 'GPT', 'Copilot', 'Perplexity',
  'ディープラーニング', '機械学習', 'ニューラル', 'Anthropic', 'DeepSeek',
  'Sora', 'Midjourney', 'Stable Diffusion', 'NVIDIA', 'Apple Intelligence',
  '自動運転', 'ロボット', 'シンギュラリティ', 'テクノロジー', 'DX', 'デジタル'
];

/**
 * 毎週金曜日12:00頃に実行する関数
 * 新しいシートを作成し、ヘッダーを設定する
 */
function createWeeklySheet() {
  const ss = SpreadsheetApp.openById(LIST_SPREADSHEET_ID);
  const dateStr = Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd");
  const sheetName = `Week_${dateStr}`;

  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName, 0); // 先頭に追加
    // ヘッダー行の設定
    sheet.appendRow(["取得日", "公開日", "タイトル", "メディア名", "URL", "検索クエリ", "カテゴリ"]);
    sheet.setFrozenRows(1);

    // スタイルの調整（任意）
    const range = sheet.getRange("A1:G1");
    range.setFontWeight("bold");
    range.setBackground("#f3f3f3");
  }
  return sheet;
}

/**
 * 毎日12:00頃に実行する関数
 * 最新のニュースを取得して、最新のシート（金曜作成）に追加する
 */
function fetchAndAppendNews() {
  const ss = SpreadsheetApp.openById(LIST_SPREADSHEET_ID);

  // 一番左（先頭）のシートをターゲットとする
  // (運用ルールとして、金曜に新しいシートが先頭に追加されるため)
  const sheet = ss.getSheets()[0];
  if (!sheet) return;

  const now = new Date();

  // 既存のデータを取得して重複チェック用にする
  const lastRow = sheet.getLastRow();
  let existingUrls = [];
  let existingTitlePrefixes = new Set();

  if (lastRow > 1) {
    // Title(3列目), URL(5列目) を取得
    const dataRange = sheet.getRange(2, 3, lastRow - 1, 3).getValues();
    dataRange.forEach(row => {
      const normalized = normalizeTitle(String(row[0]));
      if (normalized) existingTitlePrefixes.add(normalized); // 正規化タイトルの先頭10文字
      existingUrls.push(row[2]); // URL
    });
  }

  // 直前のシート（2番目）のタイトルも重複チェック対象に追加（週またぎ重複防止）
  const prevSheet = ss.getSheets()[1];
  if (prevSheet && prevSheet.getName().startsWith('Week_')) {
    const prevLastRow = prevSheet.getLastRow();
    if (prevLastRow > 1) {
      const prevTitles = prevSheet.getRange(2, 3, prevLastRow - 1, 1).getValues();
      prevTitles.forEach(row => {
        const normalized = normalizeTitle(String(row[0]));
        if (normalized) existingTitlePrefixes.add(normalized);
      });
      console.log(`前週シート「${prevSheet.getName()}」から ${prevTitles.length} 件のタイトルを重複チェック対象に追加`);
    }
  }

  const existingUrlSet = new Set(existingUrls);

  // 1. 各クエリからニュース候補を事前収集（Google News RSS）
  let pendingItems = [];
  SEARCH_QUERIES.forEach(item => {
    try {
      // --- Google News RSS ---
      const encodedQuery = encodeURIComponent(item.query + " when:1d");
      const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=ja&gl=JP&ceid=JP:ja`;
      const xml = UrlFetchApp.fetch(rssUrl).getContentText();
      const document = XmlService.parse(xml);
      const channel = document.getRootElement().getChild("channel");
      let newsItems = channel.getChildren("item").map(entry => ({
        title: entry.getChildText("title"), link: entry.getChildText("link"),
        pubDate: new Date(entry.getChildText("pubDate")),
        source: entry.getChild("source") ? entry.getChild("source").getText() : "",
        isGoogleNews: true, category: item.category, query: item.query
      }));

      // 優先クエリ以外は上位3件に制限
      if (!PRIORITY_QUERIES.includes(item.query)) {
        newsItems = newsItems.slice(0, 3);
      }

      newsItems.forEach(entry => {
        let title = entry.title;
        if (title && title.includes(" - ")) title = title.split(" - ")[0];
        if (IGNORE_SOURCES.includes(entry.source)) return;
        if (IGNORE_KEYWORDS.some(kw => title.includes(kw))) return;
        const normalizedTitle = normalizeTitle(title);
        if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;
        if (existingUrlSet.has(entry.link)) return;

        entry.title = title;
        if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        pendingItems.push(entry);
      });
      Utilities.sleep(200);
    } catch (e) { console.error(`Error gathering for ${item.query}: ${e.toString()}`); }
  });

  // 1b. YouTubeチャンネルからAI関連動画を取得
  console.log(`Fetching YouTube videos from ${YOUTUBE_CHANNELS.length} channels...`);
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  YOUTUBE_CHANNELS.forEach(ch => {
    try {
      const results = YouTube.Search.list('snippet', {
        channelId: ch.channelId,
        maxResults: 20,
        type: 'video',
        publishedAfter: oneWeekAgo.toISOString(),
        order: 'date'
      });

      if (results.items && results.items.length > 0) {
        // 再生回数と動画の長さを取得
        const videoIds = results.items.map(vid => vid.id.videoId).join(',');
        const videoDetails = YouTube.Videos.list('statistics,contentDetails', { id: videoIds });
        const viewCountMap = {};
        const durationMap = {};
        videoDetails.items.forEach(v => {
          viewCountMap[v.id] = parseInt(v.statistics.viewCount, 10) || 0;
          durationMap[v.id] = v.contentDetails.duration; // ISO 8601 形式（PT1M30S など）
        });

        // AI関連のキーワードでフィルタ＆1000再生以上＆ショート除外（60秒以上）
        const aiVideos = results.items.filter(vid => {
          const title = vid.snippet.title;
          const hasAIKeyword = AI_VIDEO_KEYWORDS.some(kw => title.includes(kw));
          const enoughViews = viewCountMap[vid.id.videoId] >= 1000;
          const isNotShort = parseDuration(durationMap[vid.id.videoId]) >= 180;
          return hasAIKeyword && enoughViews && isNotShort;
        });

        aiVideos.forEach(vid => {
          const title = vid.snippet.title;
          const normalizedTitle = normalizeTitle(title);
          if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;

          const videoUrl = `https://www.youtube.com/watch?v=${vid.id.videoId}`;
          if (existingUrlSet.has(videoUrl)) return;

          pendingItems.push({
            title: title,
            link: videoUrl,
            pubDate: new Date(vid.snippet.publishedAt),
            source: ch.name,
            category: '【7】AI関連動画PICKUP',
            query: ch.name,
            isGoogleNews: false
          });

          if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        });

        console.log(`  ${ch.name}: ${results.items.length}件中 ${aiVideos.length}件がAI関連`);
      }
      Utilities.sleep(200);
    } catch (e) { console.error(`Error fetching YouTube channel ${ch.name}: ${e.toString()}`); }
  });

  // 2. Google News リンクのデコード（1件ずつ処理）
  const googleNewsItems = pendingItems.filter(p => p.isGoogleNews);
  const decodeStartTime = new Date().getTime();
  const MAX_DECODE_TIME = 5 * 60 * 1000; // 5分

  if (googleNewsItems.length > 0) {
    console.log(`Decoding ${googleNewsItems.length} Google News links...`);
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < googleNewsItems.length; i++) {
      // 実行時間チェック
      if (new Date().getTime() - decodeStartTime > MAX_DECODE_TIME) {
        console.warn(`Time limit. Decoded ${i}/${googleNewsItems.length}. Success: ${successCount}, Fail: ${failCount}`);
        break;
      }

      const entry = googleNewsItems[i];
      try {
        const result = decodeSingleGoogleNewsUrl(entry.link);
        if (result.status && result.decoded_url) {
          entry.finalLink = result.decoded_url;
          successCount++;
        } else {
          failCount++;
        }
      } catch (e) {
        console.warn(`Decode error for ${entry.link}: ${e.toString()}`);
        failCount++;
      }

      // 進捗ログ（20件ごと）
      if ((i + 1) % 20 === 0) {
        console.log(`Progress: ${i + 1}/${googleNewsItems.length}`);
      }

      // 待機 (1〜2秒)
      Utilities.sleep(1000 + Math.random() * 1000);
    }

    console.log(`Decode complete. Success: ${successCount}, Fail: ${failCount}`);
  }

  // 3. シートへの一括書き込み
  pendingItems.forEach(entry => {
    const finalLink = entry.finalLink || entry.link;
    const pubDate = entry.pubDate;
    const diffHours = (now - pubDate) / (1000 * 60 * 60);

    if (diffHours <= 26 && !existingUrlSet.has(finalLink)) {
      sheet.appendRow([
        Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd HH:mm:ss"),
        Utilities.formatDate(pubDate, "Asia/Tokyo", "yyyy-MM-dd HH:mm"),
        entry.title,
        entry.source,
        finalLink,
        entry.query,
        entry.category
      ]);
      existingUrlSet.add(entry.link);
      existingUrlSet.add(finalLink);
      const normalizedTitle = normalizeTitle(entry.title);
      if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
    }
  });
}

/**
 * 初期設定用：トリガーをセットする関数
 * これを1回実行すると、自動実行がスケジュールされる
 */
function setupTriggers() {
  // 既存のトリガーを全削除（重複防止）
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => ScriptApp.deleteTrigger(t));

  // 土曜日 09:00 - 10:00 に createWeeklySheet を実行
  ScriptApp.newTrigger("createWeeklySheet")
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SATURDAY)
    .atHour(9)
    .create();

  // 毎日 12:30 に fetchAndAppendNews を実行
  ScriptApp.newTrigger("fetchAndAppendNews")
    .timeBased()
    .everyDays(1)
    .atHour(12)
    .nearMinute(30)
    .create();

  // 毎日 12:45 に retryDecodeUrls を実行（1回目リトライ）
  ScriptApp.newTrigger("retryDecodeUrls")
    .timeBased()
    .everyDays(1)
    .atHour(12)
    .nearMinute(45)
    .create();

  // 毎日 13:00 に retryDecodeUrls を実行（2回目リトライ）
  ScriptApp.newTrigger("retryDecodeUrls")
    .timeBased()
    .everyDays(1)
    .atHour(13)
    .nearMinute(0)
    .create();
}

/**
 * タイトルを正規化して重複判定しやすくする
 * 1. ページ番号表記（例: "(3/6 ページ)", "（第2回）", "[5]" 等）を除去
 * 2. 記号、括弧、スペース等を除去
 * 3. 先頭15文字を抽出
 */
function normalizeTitle(title) {
  if (!title) return "";
  // ページ番号表記を削除 (e.g., "(3/6 ページ)", "（第5回）", "[2/3]", "(後編)" など)
  let cleaned = title
    .replace(/[\(（]\s*\d+\s*[/／]\s*\d+\s*[ページページP部章節]*\s*[\)）]/gi, "")
    .replace(/[\(（]\s*[第其]?\s*\d+\s*[回話章部節ページP]*\s*[\)）]/gi, "")
    .replace(/[\(\[（［]\s*[前中後上下][編半]*\s*[\)\]）］]/gi, "")
    .replace(/[\[［]\s*\d+\s*[\]］]/g, "");
  // 記号や括弧などを一括除去
  cleaned = cleaned.replace(/[ \s　、。！？!?,.()（）[\[\]【】「」―—…・：:〜～]/g, "");
  return cleaned.substring(0, 15);
}

/**
 * ISO 8601 形式の動画長さを秒数に変換（PT1M30S → 90）
 * YouTube ショート除外用
 */
function parseDuration(isoDuration) {
  if (!isoDuration) return 0;
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * 単一の Google News URL をデコードして元記事URLを取得する
 * 参考: SSujitX/google-news-url-decoder のロジックを GAS 向けに移植
 * 
 * @param {string} sourceUrl - Google News の記事 URL
 * @returns {object} { status: boolean, decoded_url?: string, message?: string }
 */
function decodeSingleGoogleNewsUrl(sourceUrl) {
  try {
    // 1. Base64 文字列の抽出
    const base64Str = getBase64StrFromUrl(sourceUrl);
    if (!base64Str) {
      return { status: false, message: "Invalid Google News URL format" };
    }

    // 2. signature と timestamp の取得
    const params = getDecodingParams(base64Str);
    if (!params.status) {
      return { status: false, message: params.message };
    }

    // 3. デコード API を呼び出して元 URL を取得
    const result = decodeUrl(params.signature, params.timestamp, base64Str);
    return result;

  } catch (e) {
    return { status: false, message: `Error: ${e.toString()}` };
  }
}

/**
 * Google News URL から Base64 文字列を抽出
 * @param {string} url - Google News URL
 * @returns {string|null} Base64 文字列または null
 */
function getBase64StrFromUrl(url) {
  try {
    // news.google.com でなければ null
    if (!url || !url.includes("news.google.com")) {
      return null;
    }

    // パターン1: /articles/{base64} または /rss/articles/{base64}
    const articlesMatch = url.match(/\/articles\/([^?\/]+)/);
    if (articlesMatch && articlesMatch[1]) {
      return articlesMatch[1];
    }

    // パターン2: /read/{base64}
    const readMatch = url.match(/\/read\/([^?\/]+)/);
    if (readMatch && readMatch[1]) {
      return readMatch[1];
    }

    return null;
  } catch (e) {
    console.warn(`getBase64StrFromUrl error: ${e.toString()}`);
    return null;
  }
}

/**
 * signature と timestamp を取得
 * @param {string} base64Str - Base64 文字列
 * @returns {object} { status: boolean, signature?: string, timestamp?: string, message?: string }
 */
function getDecodingParams(base64Str) {
  const baseHeaders = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
  };

  // まず articles URL を試す
  try {
    const url = `https://news.google.com/articles/${base64Str}`;
    const response = UrlFetchApp.fetch(url, { headers: baseHeaders, muteHttpExceptions: true });

    if (response.getResponseCode() === 200) {
      const text = response.getContentText();
      const signatureMatch = text.match(/data-n-a-sg="([^"]+)"/);
      const timestampMatch = text.match(/data-n-a-ts="([^"]+)"/);

      if (signatureMatch && timestampMatch) {
        return {
          status: true,
          signature: signatureMatch[1],
          timestamp: timestampMatch[1]
        };
      }
    }
  } catch (e) {
    console.warn(`articles URL failed: ${e.toString()}`);
  }

  // フォールバック: RSS URL を試す
  try {
    const url = `https://news.google.com/rss/articles/${base64Str}`;
    const response = UrlFetchApp.fetch(url, { headers: baseHeaders, muteHttpExceptions: true });

    if (response.getResponseCode() === 200) {
      const text = response.getContentText();
      const signatureMatch = text.match(/data-n-a-sg="([^"]+)"/);
      const timestampMatch = text.match(/data-n-a-ts="([^"]+)"/);

      if (signatureMatch && timestampMatch) {
        return {
          status: true,
          signature: signatureMatch[1],
          timestamp: timestampMatch[1]
        };
      }
    }
  } catch (e) {
    console.warn(`RSS URL failed: ${e.toString()}`);
  }

  return { status: false, message: "Failed to extract signature and timestamp" };
}

/**
 * Google の内部 API を使って URL をデコード
 * 記事のロジックに準拠: encodeURIComponent を使用
 * 
 * @param {string} signature - 署名
 * @param {string} timestamp - タイムスタンプ
 * @param {string} base64Str - Base64 文字列
 * @returns {object} { status: boolean, decoded_url?: string, message?: string }
 */
function decodeUrl(signature, timestamp, base64Str) {
  try {
    const apiUrl = "https://news.google.com/_/DotsSplashUi/data/batchexecute";

    // 記事のロジックに準拠した payload 構築
    const payload = [
      "Fbv4je",
      `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${base64Str}",${timestamp},"${signature}"]`
    ];

    // 記事のロジック: f.req={quote(json.dumps([[payload]]))}
    // GAS では encodeURIComponent を使用
    const requestBody = "f.req=" + encodeURIComponent(JSON.stringify([[payload]]));

    const options = {
      method: "post",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      },
      payload: requestBody,
      muteHttpExceptions: true
    };

    const response = UrlFetchApp.fetch(apiUrl, options);

    if (response.getResponseCode() !== 200) {
      return { status: false, message: `HTTP ${response.getResponseCode()}` };
    }

    const responseText = response.getContentText();

    // レスポンスが HTML の場合はブロックされている
    if (responseText.trim().startsWith("<")) {
      return { status: false, message: "Blocked by Google (HTML response)" };
    }

    // 記事のロジックに準拠: split("\n\n") して [1] を取得、[:-2] して [0][2] から [1] を取得
    const splitted = responseText.split("\n\n");
    if (splitted.length < 2) {
      return { status: false, message: "Invalid response format" };
    }

    // 記事では json.loads(splitted[1])[:-2] として末尾2つを削除しているが、
    // JavaScript で同じことをする
    let parsedData = JSON.parse(splitted[1]);
    if (Array.isArray(parsedData) && parsedData.length >= 2) {
      parsedData = parsedData.slice(0, -2);
    }

    // [0][2] から JSON を取り出し、[1] が URL
    if (parsedData && parsedData[0] && parsedData[0][2]) {
      const innerData = JSON.parse(parsedData[0][2]);
      if (innerData && innerData[1]) {
        return { status: true, decoded_url: innerData[1] };
      }
    }

    return { status: false, message: "Could not extract URL from response" };

  } catch (e) {
    return { status: false, message: `decodeUrl error: ${e.toString()}` };
  }
}

/**
 * シート内の未デコード URL を再試行する関数
 * 毎日 12:45 と 13:00 に実行
 */
function retryDecodeUrls() {
  const ss = SpreadsheetApp.openById(LIST_SPREADSHEET_ID);
  const sheet = ss.getSheets()[0];
  if (!sheet) return;

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  // URL列（5列目）を取得
  const urlRange = sheet.getRange(2, 5, lastRow - 1, 1);
  const urls = urlRange.getValues();

  const startTime = new Date().getTime();
  const MAX_TIME = 5 * 60 * 1000; // 5分
  let successCount = 0;
  let failCount = 0;
  let skippedCount = 0;

  console.log(`Retrying decode for ${urls.length} rows...`);

  for (let i = 0; i < urls.length; i++) {
    // 時間チェック
    if (new Date().getTime() - startTime > MAX_TIME) {
      console.warn(`Time limit. Processed ${i}/${urls.length}`);
      break;
    }

    const url = urls[i][0];

    // Google News URL でない場合はスキップ（既にデコード済み）
    if (!url || !url.includes("news.google.com")) {
      skippedCount++;
      continue;
    }

    try {
      const result = decodeSingleGoogleNewsUrl(url);
      if (result.status && result.decoded_url) {
        // セルを更新
        sheet.getRange(i + 2, 5).setValue(result.decoded_url);
        successCount++;
      } else {
        failCount++;
      }
    } catch (e) {
      console.warn(`Retry error for row ${i + 2}: ${e.toString()}`);
      failCount++;
    }

    // 待機 (1〜2秒)
    Utilities.sleep(1000 + Math.random() * 1000);

    // 進捗ログ（30件ごと）
    if ((i + 1) % 30 === 0) {
      console.log(`Retry progress: ${i + 1}/${urls.length}`);
    }
  }

  console.log(`Retry complete. Success: ${successCount}, Fail: ${failCount}, Skipped: ${skippedCount}`);
}

/**
 * スプレッドシートを開いた時にカスタムメニューを追加
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('📰 AIニュース取得')
    .addItem('今日のニュースを取得', 'fetchAndAppendNews')
    .addItem('過去7日分を取得', 'fetchWeeklyNews')
    .addItem('期間を指定して取得', 'showPeriodPicker')
    .addItem('日付を指定して取得', 'showDatePicker')
    .addItem('週次シートを作成', 'createWeeklySheet')
    .addSeparator()
    .addItem('トリガーを設定', 'setupTriggers')
    .addToUi();
}

/**
 * 日付選択ダイアログを表示
 */
function showDatePicker() {
  const html = HtmlService.createHtmlOutput(`
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .container { display: flex; flex-direction: column; gap: 15px; }
        label { font-weight: bold; color: #333; }
        input[type="date"] { 
          padding: 10px; font-size: 16px; border: 1px solid #ccc; 
          border-radius: 5px; width: 200px; 
        }
        .btn-group { display: flex; gap: 10px; margin-top: 10px; }
        button { 
          padding: 10px 20px; font-size: 14px; border: none; 
          border-radius: 5px; cursor: pointer; 
        }
        .primary { background: #4285f4; color: white; }
        .primary:hover { background: #3367d6; }
        .secondary { background: #f1f1f1; }
        .secondary:hover { background: #e1e1e1; }
        .info { font-size: 12px; color: #666; margin-top: 10px; }
      </style>
    </head>
    <body>
      <div class="container">
        <label>ニュースを取得する日付を選択:</label>
        <input type="date" id="targetDate" value="${new Date().toISOString().split('T')[0]}">
        <div class="btn-group">
          <button class="primary" id="execBtn" onclick="executeFetch(this)">取得開始</button>
          <button class="secondary" onclick="google.script.host.close()">キャンセル</button>
        </div>
        <p class="info">※ 指定した日付から過去24時間のニュースを取得します</p>
      </div>
      <script>
        function executeFetch(btn) {
          const date = document.getElementById('targetDate').value;
          if (!date) {
            alert('日付を選択してください');
            return;
          }
          
          btn.disabled = true;
          btn.innerText = '取得中...';
          
          google.script.run
            .withSuccessHandler(() => {
              google.script.host.close();
            })
            .withFailureHandler((err) => {
              alert('エラーが発生しました: ' + err.message);
              btn.disabled = false;
              btn.innerText = '取得開始';
            })
            .fetchNewsByDate(date);
        }
      </script>
    </body>
    </html>
  `)
    .setWidth(350)
    .setHeight(200);

  SpreadsheetApp.getUi().showModalDialog(html, '📅 日付を指定してニュース取得');
}

/**
 * 過去7日分のニュースを取得
 */
function fetchWeeklyNews() {
  fetchNewsByPeriod("7d");
}

/**
 * 期間選択ダイアログを表示
 */
function showPeriodPicker() {
  const today = new Date();
  const weekAgo = new Date();
  weekAgo.setDate(today.getDate() - 7);

  const html = HtmlService.createHtmlOutput(`
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .container { display: flex; flex-direction: column; gap: 15px; }
        label { font-weight: bold; color: #333; }
        input[type="date"] { 
          padding: 10px; font-size: 16px; border: 1px solid #ccc; 
          border-radius: 5px; width: 200px; 
        }
        .date-row { display: flex; align-items: center; gap: 10px; }
        .btn-group { display: flex; gap: 10px; margin-top: 10px; }
        button { 
          padding: 10px 20px; font-size: 14px; border: none; 
          border-radius: 5px; cursor: pointer; 
        }
        .primary { background: #4285f4; color: white; }
        .primary:hover { background: #3367d6; }
        .secondary { background: #f1f1f1; }
        .secondary:hover { background: #e1e1e1; }
        .info { font-size: 12px; color: #666; margin-top: 10px; }
      </style>
    </head>
    <body>
      <div class="container">
        <label>取得期間を選択:</label>
        <div class="date-row">
          <input type="date" id="startDate" value="${weekAgo.toISOString().split('T')[0]}">
          <span>〜</span>
          <input type="date" id="endDate" value="${today.toISOString().split('T')[0]}">
        </div>
        <div class="btn-group">
          <button class="primary" id="execBtn" onclick="executeFetch(this)">取得開始</button>
          <button class="secondary" onclick="google.script.host.close()">キャンセル</button>
        </div>
        <p class="info">※ 指定期間内の上位ニュースを取得します（各キーワード最大3件）</p>
      </div>
      <script>
        function executeFetch(btn) {
          const startDate = document.getElementById('startDate').value;
          const endDate = document.getElementById('endDate').value;
          if (!startDate || !endDate) {
            alert('開始日と終了日を選択してください');
            return;
          }
          if (startDate > endDate) {
            alert('開始日は終了日より前にしてください');
            return;
          }
          
          btn.disabled = true;
          btn.innerText = '取得中...';
          
          google.script.run
            .withSuccessHandler(() => {
              google.script.host.close();
            })
            .withFailureHandler((err) => {
              alert('エラーが発生しました: ' + err.message);
              btn.disabled = false;
              btn.innerText = '取得開始';
            })
            .fetchNewsByPeriod(startDate + ',' + endDate);
        }
      </script>
    </body>
    </html>
  `)
    .setWidth(400)
    .setHeight(220);

  SpreadsheetApp.getUi().showModalDialog(html, '📅 期間を指定してニュース取得');
}

/**
 * 指定した期間のニュースを取得
 * @param {string} periodParam - "7d" または "YYYY-MM-DD,YYYY-MM-DD" 形式
 */
function fetchNewsByPeriod(periodParam) {
  const ss = SpreadsheetApp.openById(LIST_SPREADSHEET_ID);
  const sheet = ss.getSheets()[0];
  if (!sheet) return;

  const now = new Date();
  let dateQuery = "";

  if (periodParam === "7d") {
    dateQuery = "when:7d";
  } else if (periodParam.includes(",")) {
    const [startStr, endStr] = periodParam.split(",");
    dateQuery = `after:${startStr} before:${endStr}`;
  } else {
    dateQuery = "when:1d";
  }

  // 既存のデータを取得して重複チェック用にする
  const lastRow = sheet.getLastRow();
  let existingUrls = [];
  let existingTitlePrefixes = new Set();

  if (lastRow > 1) {
    const dataRange = sheet.getRange(2, 3, lastRow - 1, 3).getValues();
    dataRange.forEach(row => {
      const normalized = normalizeTitle(String(row[0]));
      if (normalized) existingTitlePrefixes.add(normalized);
      existingUrls.push(row[2]);
    });
  }
  const existingUrlSet = new Set(existingUrls);

  // 1. 各クエリからニュース候補を事前収集（Google News RSS）
  let pendingItems = [];
  SEARCH_QUERIES.forEach(item => {
    try {
      // --- Google News RSS ---
      const encodedQuery = encodeURIComponent(item.query + " " + dateQuery);
      const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=ja&gl=JP&ceid=JP:ja`;
      const xml = UrlFetchApp.fetch(rssUrl).getContentText();
      const document = XmlService.parse(xml);
      const channel = document.getRootElement().getChild("channel");
      let newsItems = channel.getChildren("item").map(entry => ({
        title: entry.getChildText("title"), link: entry.getChildText("link"),
        pubDate: new Date(entry.getChildText("pubDate")),
        source: entry.getChild("source") ? entry.getChild("source").getText() : "",
        isGoogleNews: true, category: item.category, query: item.query
      }));

      // 上位3件に制限（優先クエリ除く）
      if (!PRIORITY_QUERIES.includes(item.query)) {
        newsItems = newsItems.slice(0, 3);
      }

      newsItems.forEach(entry => {
        let title = entry.title;
        if (title && title.includes(" - ")) title = title.split(" - ")[0];
        if (IGNORE_SOURCES.includes(entry.source)) return;
        if (IGNORE_KEYWORDS.some(kw => title.includes(kw))) return;
        const normalizedTitle = normalizeTitle(title);
        if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;
        if (existingUrlSet.has(entry.link)) return;

        entry.title = title;
        if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        pendingItems.push(entry);
      });
      Utilities.sleep(200);
    } catch (e) { console.error(`Error gathering for ${item.query}: ${e.toString()}`); }
  });

  // 1b. YouTubeチャンネルからAI関連動画を取得
  console.log(`Fetching YouTube videos from ${YOUTUBE_CHANNELS.length} channels...`);
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  YOUTUBE_CHANNELS.forEach(ch => {
    try {
      const results = YouTube.Search.list('snippet', {
        channelId: ch.channelId,
        maxResults: 20,
        type: 'video',
        publishedAfter: oneWeekAgo.toISOString(),
        order: 'date'
      });

      if (results.items && results.items.length > 0) {
        const videoIds = results.items.map(vid => vid.id.videoId).join(',');
        const videoDetails = YouTube.Videos.list('statistics,contentDetails', { id: videoIds });
        const viewCountMap = {};
        const durationMap = {};
        videoDetails.items.forEach(v => {
          viewCountMap[v.id] = parseInt(v.statistics.viewCount, 10) || 0;
          durationMap[v.id] = v.contentDetails.duration;
        });

        const aiVideos = results.items.filter(vid => {
          const title = vid.snippet.title;
          const hasAIKeyword = AI_VIDEO_KEYWORDS.some(kw => title.includes(kw));
          const enoughViews = viewCountMap[vid.id.videoId] >= 1000;
          const isNotShort = parseDuration(durationMap[vid.id.videoId]) >= 180;
          return hasAIKeyword && enoughViews && isNotShort;
        });

        aiVideos.forEach(vid => {
          const title = vid.snippet.title;
          const normalizedTitle = normalizeTitle(title);
          if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;

          const videoUrl = `https://www.youtube.com/watch?v=${vid.id.videoId}`;
          if (existingUrlSet.has(videoUrl)) return;

          pendingItems.push({
            title: title,
            link: videoUrl,
            pubDate: new Date(vid.snippet.publishedAt),
            source: ch.name,
            category: '【7】AI関連動画PICKUP',
            query: ch.name,
            isGoogleNews: false
          });

          if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        });

        console.log(`  ${ch.name}: ${results.items.length}件中 ${aiVideos.length}件がAI関連`);
      }
      Utilities.sleep(200);
    } catch (e) { console.error(`Error fetching YouTube channel ${ch.name}: ${e.toString()}`); }
  });

  // 2. Google News リンクのデコード（1件ずつ処理）
  const googleNewsItems = pendingItems.filter(p => p.isGoogleNews);
  const decodeStartTime = new Date().getTime();
  const MAX_DECODE_TIME = 5 * 60 * 1000; // 5分

  if (googleNewsItems.length > 0) {
    console.log(`Decoding ${googleNewsItems.length} Google News links...`);
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < googleNewsItems.length; i++) {
      // 実行時間チェック
      if (new Date().getTime() - decodeStartTime > MAX_DECODE_TIME) {
        console.warn(`Time limit. Decoded ${i}/${googleNewsItems.length}. Success: ${successCount}, Fail: ${failCount}`);
        break;
      }

      const entry = googleNewsItems[i];
      try {
        const result = decodeSingleGoogleNewsUrl(entry.link);
        if (result.status && result.decoded_url) {
          entry.finalLink = result.decoded_url;
          successCount++;
        } else {
          failCount++;
        }
      } catch (e) {
        console.warn(`Decode error for ${entry.link}: ${e.toString()}`);
        failCount++;
      }

      // 進捗ログ（20件ごと）
      if ((i + 1) % 20 === 0) {
        console.log(`Progress: ${i + 1}/${googleNewsItems.length}`);
      }

      // 待機 (1〜2秒)
      Utilities.sleep(1000 + Math.random() * 1000);
    }

    console.log(`Decode complete. Success: ${successCount}, Fail: ${failCount}`);
  }

  // 3. シートへの一括書き込み
  pendingItems.forEach(entry => {
    const finalLink = entry.finalLink || entry.link;
    if (!existingUrlSet.has(finalLink)) {
      sheet.appendRow([
        Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd HH:mm:ss"),
        Utilities.formatDate(entry.pubDate, "Asia/Tokyo", "yyyy-MM-dd HH:mm"),
        entry.title,
        entry.source,
        finalLink,
        entry.query,
        entry.category
      ]);
      existingUrlSet.add(entry.link);
      existingUrlSet.add(finalLink);
      const normalizedTitle = normalizeTitle(entry.title);
      if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
    }
  });

  console.log(`Period fetch complete. Added ${pendingItems.length} items.`);
}

/**
 * 指定した日付のニュースを取得
 * @param {string} dateString - 日付文字列 (YYYY-MM-DD形式)
 */
function fetchNewsByDate(dateString) {
  const targetDate = new Date(dateString + "T23:59:59+09:00"); // 指定日の終わり
  const ss = SpreadsheetApp.openById(LIST_SPREADSHEET_ID);
  const sheet = ss.getSheets()[0];
  if (!sheet) return;

  // 既存のデータを取得して重複チェック用にする
  const lastRow = sheet.getLastRow();
  let existingUrls = [];
  let existingTitlePrefixes = new Set();

  if (lastRow > 1) {
    const dataRange = sheet.getRange(2, 3, lastRow - 1, 3).getValues();
    dataRange.forEach(row => {
      const normalized = normalizeTitle(String(row[0]));
      if (normalized) existingTitlePrefixes.add(normalized);
      existingUrls.push(row[2]);
    });
  }
  const existingUrlSet = new Set(existingUrls);

  // 1. 各クエリからニュース候補を事前収集（Google News RSS）
  let pendingItems = [];
  SEARCH_QUERIES.forEach(item => {
    try {
      // --- Google News RSS ---
      const afterDate = new Date(targetDate);
      afterDate.setDate(afterDate.getDate() - 1);
      const afterStr = Utilities.formatDate(afterDate, "Asia/Tokyo", "yyyy-MM-dd");
      const beforeStr = Utilities.formatDate(targetDate, "Asia/Tokyo", "yyyy-MM-dd");

      const encodedQuery = encodeURIComponent(`${item.query} after:${afterStr} before:${beforeStr}`);
      const rssUrl = `https://news.google.com/rss/search?q=${encodedQuery}&hl=ja&gl=JP&ceid=JP:ja`;
      const xml = UrlFetchApp.fetch(rssUrl).getContentText();
      const document = XmlService.parse(xml);
      const channel = document.getRootElement().getChild("channel");
      let newsItems = channel.getChildren("item").map(entry => ({
        title: entry.getChildText("title"), link: entry.getChildText("link"),
        pubDate: new Date(entry.getChildText("pubDate")),
        source: entry.getChild("source") ? entry.getChild("source").getText() : "",
        isGoogleNews: true, category: item.category, query: item.query
      }));

      // 優先クエリ以外は上位3件に制限
      if (!PRIORITY_QUERIES.includes(item.query)) {
        newsItems = newsItems.slice(0, 3);
      }

      newsItems.forEach(entry => {
        let title = entry.title;
        if (title && title.includes(" - ")) title = title.split(" - ")[0];
        if (IGNORE_SOURCES.includes(entry.source)) return;
        if (IGNORE_KEYWORDS.some(kw => title.includes(kw))) return;
        const normalizedTitle = normalizeTitle(title);
        if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;
        if (existingUrlSet.has(entry.link)) return;

        entry.title = title;
        if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        pendingItems.push(entry);
      });
      Utilities.sleep(200);
    } catch (e) { console.error(`Error gathering for ${item.query}: ${e.toString()}`); }
  });

  // 1b. YouTubeチャンネルからAI関連動画を取得
  console.log(`Fetching YouTube videos from ${YOUTUBE_CHANNELS.length} channels...`);
  const oneWeekAgo = new Date(targetDate);
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  YOUTUBE_CHANNELS.forEach(ch => {
    try {
      const results = YouTube.Search.list('snippet', {
        channelId: ch.channelId,
        maxResults: 20,
        type: 'video',
        publishedAfter: oneWeekAgo.toISOString(),
        publishedBefore: targetDate.toISOString(),
        order: 'date'
      });

      if (results.items && results.items.length > 0) {
        const videoIds = results.items.map(vid => vid.id.videoId).join(',');
        const videoDetails = YouTube.Videos.list('statistics,contentDetails', { id: videoIds });
        const viewCountMap = {};
        const durationMap = {};
        videoDetails.items.forEach(v => {
          viewCountMap[v.id] = parseInt(v.statistics.viewCount, 10) || 0;
          durationMap[v.id] = v.contentDetails.duration;
        });

        const aiVideos = results.items.filter(vid => {
          const title = vid.snippet.title;
          const hasAIKeyword = AI_VIDEO_KEYWORDS.some(kw => title.includes(kw));
          const enoughViews = viewCountMap[vid.id.videoId] >= 1000;
          const isNotShort = parseDuration(durationMap[vid.id.videoId]) >= 180;
          return hasAIKeyword && enoughViews && isNotShort;
        });

        aiVideos.forEach(vid => {
          const title = vid.snippet.title;
          const normalizedTitle = normalizeTitle(title);
          if (normalizedTitle && existingTitlePrefixes.has(normalizedTitle)) return;

          const videoUrl = `https://www.youtube.com/watch?v=${vid.id.videoId}`;
          if (existingUrlSet.has(videoUrl)) return;

          pendingItems.push({
            title: title,
            link: videoUrl,
            pubDate: new Date(vid.snippet.publishedAt),
            source: ch.name,
            category: '【7】AI関連動画PICKUP',
            query: ch.name,
            isGoogleNews: false
          });

          if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
        });

        console.log(`  ${ch.name}: ${results.items.length}件中 ${aiVideos.length}件がAI関連`);
      }
      Utilities.sleep(200);
    } catch (e) { console.error(`Error fetching YouTube channel ${ch.name}: ${e.toString()}`); }
  });

  // 2. Google News リンクのデコード（1件ずつ処理）
  const googleNewsItems = pendingItems.filter(p => p.isGoogleNews);
  const decodeStartTime = new Date().getTime();
  const MAX_DECODE_TIME = 5 * 60 * 1000; // 5分

  if (googleNewsItems.length > 0) {
    console.log(`Decoding ${googleNewsItems.length} Google News links...`);
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < googleNewsItems.length; i++) {
      // 実行時間チェック
      if (new Date().getTime() - decodeStartTime > MAX_DECODE_TIME) {
        console.warn(`Time limit. Decoded ${i}/${googleNewsItems.length}. Success: ${successCount}, Fail: ${failCount}`);
        break;
      }

      const entry = googleNewsItems[i];
      try {
        const result = decodeSingleGoogleNewsUrl(entry.link);
        if (result.status && result.decoded_url) {
          entry.finalLink = result.decoded_url;
          successCount++;
        } else {
          failCount++;
        }
      } catch (e) {
        console.warn(`Decode error for ${entry.link}: ${e.toString()}`);
        failCount++;
      }

      // 進捗ログ（20件ごと）
      if ((i + 1) % 20 === 0) {
        console.log(`Progress: ${i + 1}/${googleNewsItems.length}`);
      }

      // 待機 (1〜2秒)
      Utilities.sleep(1000 + Math.random() * 1000);
    }

    console.log(`Decode complete. Success: ${successCount}, Fail: ${failCount}`);
  }

  // 3. シートへの一括書き込み
  let addedCount = 0;
  pendingItems.forEach(entry => {
    const finalLink = entry.finalLink || entry.link;
    const pubDate = entry.pubDate;
    const diffHours = (targetDate - pubDate) / (1000 * 60 * 60);

    if (diffHours >= 0 && diffHours <= 26 && !existingUrlSet.has(finalLink)) {
      sheet.appendRow([
        Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd HH:mm:ss"),
        Utilities.formatDate(pubDate, "Asia/Tokyo", "yyyy-MM-dd HH:mm"),
        entry.title,
        entry.source,
        finalLink,
        entry.query,
        entry.category
      ]);
      existingUrlSet.add(entry.link);
      existingUrlSet.add(finalLink);
      const normalizedTitle = normalizeTitle(entry.title);
      if (normalizedTitle) existingTitlePrefixes.add(normalizedTitle);
      addedCount++;
    }
  });

  // 完了通知
  SpreadsheetApp.getUi().alert(`✅ 完了\n\n${dateString} のニュースを ${addedCount} 件追加しました。`);
}
