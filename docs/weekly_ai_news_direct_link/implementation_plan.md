# 実装計画：Google News ダイレクトリンク変換

Google News RSS から取得できるリンク（`news.google.com/articles/...`）を、実際のニュースサイトのダイレクトリンクに変換して保存するように変更します。

## 変換の仕組み

Google News のリンクは、ブラウザでアクセスすると実際の記事ページへリダイレクトされます。Google Apps Script の `UrlFetchApp` を使用して、このリダイレクトを追跡し、最終的な URL を取得します。

> [!NOTE]
> Google News の URL にはエンコードされた規則性がありますが、そのデコードロジックは公式には公開されておらず、仕様変更に弱いため、`UrlFetchApp` の `followRedirects: true`（デフォルト）を利用して実際のレスポンス URL を取得する方法が最も確実です。

## 変更内容

### [スクリプト]
#### [MODIFY] [weekly_ai_news_fetcher.js](file:///Users/apple/Documents/Cursor/週刊AIのニュース/docs/weekly_ai_news/weekly_ai_news_fetcher.js)
*   URLを変換するためのヘルパー関数 `getDirectLink(googleNewsUrl)` を追加。
*   `fetchAndAppendNews` 内で `entry.getChildText("link")` を取得した後、この関数を通してダイレクトリンクに変換してからシートに書き込むように修正。

## 検証計画

### 確認項目
*   URLが `news.google.com` ではなく、各メディア（`itmedia.co.jp`, `nikkei.com` 等）のドメインになっていること。
*   大量のニュースを取得する際に、各URLへのリクエストが発生するため、実行時間制限（GASの制限）にかからないか、必要に応じて処理件数を調整するか検討する。
