# 実装計画：Google News 高度デコーダー (2025年版方式)

Google News の最新仕様に基づき、署名とタイムスタンプを使用して元URLを復元するロジックを実装します。

## 変更内容の概要

### 1. 新規ヘルパー関数の追加
以下の3つの機能を備えた `resolveGoogleNewsUrl` 関数を実装します。
- **Params抽出**: `https://news.google.com/articles/...` を取得して `data-n-a-sg` / `data-n-a-ts` を抽出。
- **APIリクエスト**: `batchexecute` エンドポイントに対し、署名付きのPOSTリクエストを送信。
- **JSONパース**: Google独自の入れ子状のレスポンスからURLを抽出。

### 2. メインループの最適化
- デコード処理は「NGキーワード」「NGソース」「タイトル重複」の**全てのフィルタを通過した後**にのみ実行します。
- これにより、不要な通信を避け、実行時間の浪費を防ぎます。

## 実装の詳細（ロジック）

### batchexecute へのペイロード
Python記事にある以下のペイロード形式をJSで構築します。
```javascript
const payload = [
  "Fbv4je",
  JSON.stringify(["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en"],...], base64Str, timestamp, signature])
];
```

## 検証計画
- 特定の Google News URL を入力し、そこから `yahoo.co.jp` や `itmedia.co.jp` などの元ドメインが正しく返ってくるかログで確認します。
- 通信エラーが発生した場合のフォールバック（元の Google News リンクのまま保存）が動作することを確認します。
