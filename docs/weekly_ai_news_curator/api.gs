/**
 * api.gs - Gemini API, Tavily API を叩く関数群
 */

// ==================== Gemini API ====================

/**
 * Gemini API を呼び出して選別（JSON形式でレスポンス）
 * @param {Array} articles - 記事リスト [{title, url}, ...]
 * @param {string} model - 使用するモデル名
 * @returns {Array} 選別結果のJSON配列
 */
function callGeminiForFiltering(articles, model) {
  const apiKey = getGeminiApiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // 入力データをテキスト形式に変換
  const inputText = articles.map((a, i) => `${i + 1}. タイトル: ${a.title}\n   URL: ${a.url}`).join('\n\n');

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: inputText }]
      }
    ],
    systemInstruction: {
      parts: [{ text: FILTER_SYSTEM_PROMPT }]
    },
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2
    }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, options);
    const responseCode = response.getResponseCode();

    if (responseCode !== 200) {
      console.error(`Gemini API Error: ${responseCode} - ${response.getContentText()}`);
      return [];
    }

    const json = JSON.parse(response.getContentText());
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    
    // JSONパース
    return JSON.parse(text);
  } catch (e) {
    console.error(`Gemini Filtering Error: ${e.toString()}`);
    return [];
  }
}

/**
 * Gemini API を呼び出して記事を執筆
 * @param {string} title - 記事タイトル
 * @param {string} url - 記事URL
 * @param {string} content - Tavilyで取得した本文（取得失敗時は空文字）
 * @param {string} model - 使用するモデル名
 * @returns {string} 生成された記事（Markdown形式）
 */
function callGeminiForWriting(title, url, content, model) {
  const apiKey = getGeminiApiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // ユーザープロンプトの構築
  let userPrompt = `以下のニュースについて記事を作成してください。\n\n`;
  userPrompt += `タイトル: ${title}\n`;
  userPrompt += `URL: ${url}\n`;
  
  if (content && content.length > 0) {
    // 本文が長すぎる場合は切り詰め
    const truncatedContent = content.length > 5000 ? content.substring(0, 5000) + '...' : content;
    userPrompt += `\n本文:\n${truncatedContent}`;
  } else {
    userPrompt += `\n※ 本文の取得に失敗しました。タイトルから推測して記事を作成してください。`;
  }

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }]
      }
    ],
    systemInstruction: {
      parts: [{ text: WRITING_SYSTEM_PROMPT }]
    },
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024
    }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, options);
    const responseCode = response.getResponseCode();

    if (responseCode !== 200) {
      console.error(`Gemini Writing API Error: ${responseCode} - ${response.getContentText()}`);
      return `## ${title}\n\n記事の生成に失敗しました。\n\n(${url})`;
    }

    const json = JSON.parse(response.getContentText());
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    return text || `## ${title}\n\n記事の生成に失敗しました。\n\n(${url})`;
  } catch (e) {
    console.error(`Gemini Writing Error: ${e.toString()}`);
    return `## ${title}\n\n記事の生成に失敗しました。\n\n(${url})`;
  }
}

// ==================== Tavily API ====================

/**
 * Tavily Extract API を呼び出してURL本文を取得
 * @param {string} url - 取得対象のURL
 * @returns {object} { success: boolean, content: string }
 */
function callTavilyExtract(url) {
  const apiKey = getTavilyApiKey();
  const endpoint = 'https://api.tavily.com/extract';

  const payload = {
    api_key: apiKey,
    urls: [url],
    include_images: false
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, options);
    const responseCode = response.getResponseCode();

    if (responseCode !== 200) {
      console.warn(`Tavily API Error for ${url}: ${responseCode}`);
      return { success: false, content: '' };
    }

    const json = JSON.parse(response.getContentText());
    
    // results配列から raw_content を取得
    if (json.results && json.results.length > 0) {
      const rawContent = json.results[0].raw_content || '';
      return { success: true, content: rawContent };
    }

    return { success: false, content: '' };
  } catch (e) {
    console.warn(`Tavily Extract Error for ${url}: ${e.toString()}`);
    return { success: false, content: '' };
  }
}
