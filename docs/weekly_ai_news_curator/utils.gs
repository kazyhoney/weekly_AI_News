/**
 * utils.gs - ユーティリティ関数群
 */

/**
 * 配列を指定サイズのバッチに分割
 * @param {Array} array - 分割対象の配列
 * @param {number} size - バッチサイズ
 * @returns {Array} バッチ配列の配列
 */
function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * 選別結果をカテゴリごとにグループ化し、スコア順でソート
 * @param {Array} articles - 選別済み記事配列
 * @returns {Object} カテゴリ名をキーとした記事配列のオブジェクト
 */
function groupByCategory(articles) {
  const grouped = {};

  articles.forEach(article => {
    const category = article.category;
    
    // "除外" カテゴリはスキップ
    if (category === '除外' || !category) return;
    
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(article);
  });

  // 各カテゴリ内でスコア降順にソート
  Object.keys(grouped).forEach(category => {
    grouped[category].sort((a, b) => (b.score || 0) - (a.score || 0));
  });

  return grouped;
}

/**
 * 各カテゴリの上位N件に絞り込む
 * @param {Object} groupedArticles - カテゴリ別記事オブジェクト
 * @param {number} limit - 各カテゴリの上限数
 * @returns {Object} 絞り込み後のオブジェクト
 */
function limitPerCategory(groupedArticles, limit) {
  const limited = {};
  
  Object.keys(groupedArticles).forEach(category => {
    limited[category] = groupedArticles[category].slice(0, limit);
  });
  
  return limited;
}

/**
 * 今日の日付を YYYY-MM-DD 形式で取得
 * @returns {string} 日付文字列
 */
function getTodayString() {
  return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd');
}

/**
 * URL重複を除去
 * @param {Array} articles - 記事配列
 * @returns {Array} 重複除去後の配列
 */
function deduplicateByUrl(articles) {
  const seen = new Set();
  return articles.filter(article => {
    if (seen.has(article.url)) {
      return false;
    }
    seen.add(article.url);
    return true;
  });
}

/**
 * カテゴリ順でソートされた記事リストを生成
 * @param {Object} groupedArticles - カテゴリ別記事オブジェクト
 * @returns {Array} カテゴリ順にフラット化された記事配列（カテゴリ情報付き）
 */
function flattenByOrder(groupedArticles) {
  const result = [];
  
  CATEGORY_ORDER.forEach(category => {
    if (groupedArticles[category] && groupedArticles[category].length > 0) {
      groupedArticles[category].forEach(article => {
        result.push({
          ...article,
          displayCategory: category
        });
      });
    }
  });
  
  return result;
}

/**
 * Markdown形式のドキュメントテキストを生成
 * @param {Array} articles - 記事配列（displayCategory, content 付き）
 * @returns {string} Markdown形式のテキスト
 */
function generateMarkdownDocument(articles) {
  let markdown = '';
  let currentCategory = '';
  
  articles.forEach(article => {
    // カテゴリが変わったら見出しを挿入
    if (article.displayCategory !== currentCategory) {
      currentCategory = article.displayCategory;
      markdown += `\n# ${currentCategory}\n\n`;
    }
    
    // 記事本文を追加
    markdown += article.generatedContent + '\n\n';
  });
  
  return markdown.trim();
}
