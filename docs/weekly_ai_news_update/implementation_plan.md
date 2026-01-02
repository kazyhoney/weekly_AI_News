# 実装計画：週刊AIニュースキュレーション仕様の適用

週刊AIニュースのキュレーション仕様を、Google Apps Script (`weekly_ai_news_fetcher.js`) に適用し、仕様ドキュメントをプロジェクト内に整備します。

## 変更内容の概要

1.  **仕様ドキュメントの作成**: いただいたキュレーション指針と参照元リストを、プロジェクト内でいつでも参照できるようにマークダウン形式で保存します。
2.  **カテゴリ構成の更新**: スクリプト内のカテゴリを、仕様通りの7部門に更新します。
3.  **スケジュールの変更**: 月曜日配信に合わせて、シート作成を前週の金曜日から、配信週の月曜日に変更します。
4.  **検索クエリの強化**: 仕様にあるキーワードや参照サイトを考慮したクエリに更新します。

## 提案される変更

### [ドキュメント]
#### [NEW] [curation_policy.md](file:///Users/apple/Documents/Cursor/週刊AIのニュース/docs/weekly_ai_news/curation_policy.md)
*   配信サイクル、ターゲット、7つのカテゴリ、編集方針を記述。

#### [NEW] [source_list.md](file:///Users/apple/Documents/Cursor/週刊AIのニュース/docs/weekly_ai_news/source_list.md)
*   提供された参照ニュースサイト・情報源の一覧を整理して記述。

### [スクリプト]
#### [MODIFY] [weekly_ai_news_fetcher.js](file:///Users/apple/Documents/Cursor/週刊AIのニュース/docs/weekly_ai_news/weekly_ai_news_fetcher.js)
*   `SEARCH_QUERIES`: カテゴリ名を更新し、クエリを追加・整理。
*   `createWeeklySheet`: シート名の作成ロジック（月曜基準）を確認。
*   `setupTriggers`: 金曜ではなく月曜に新シートを作成するように変更。

## 検証計画

### 自動テスト / スクリプト検証
*   GASのエディタで各関数（`createWeeklySheet`, `fetchAndAppendNews`）を手動実行し、新しいカテゴリ構成でエラーなくシートが生成・更新されることを確認します（※本環境ではGASの実行はできないため、コードのロジック検証に努めます）。

### 手動確認
*   生成された仕様ドキュメントの内容が、提供された仕様と一致しているか確認します。
*   スクリプト内のカテゴリ、スケジュール設定が仕様通りであることを確認します。
