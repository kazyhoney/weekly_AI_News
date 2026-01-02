# 週刊AIニュースキュレーター

収集済みスプレッドシートからニュースを読み込み、AIで重要記事を選別・要約し、Googleドキュメントに出力する自動化ツール。

## ファイル構成

| ファイル | 説明 |
|----------|------|
| `main.gs` | メイン処理フロー（実行エントリーポイント） |
| `config.gs` | 設定値、APIキー取得、システムプロンプト定数 |
| `api.gs` | Gemini API, Tavily API の呼び出し関数 |
| `utils.gs` | ユーティリティ関数群 |

## セットアップ手順

### 1. GASプロジェクト作成

1. [Google Apps Script](https://script.google.com/) を開く
2. 「新しいプロジェクト」を作成
3. プロジェクト名を「週刊AIニュースキュレーター」に変更

### 2. ファイル追加

1. 既存の `Code.gs` を `main.gs` にリネーム
2. 「+」→「スクリプト」で以下を追加：
   - `config`
   - `api`
   - `utils`
3. 各ファイルの内容をコピー＆ペースト

### 3. スクリプトプロパティ設定

1. 左メニュー「⚙️ プロジェクトの設定」をクリック
2. 「スクリプト プロパティ」セクションで「プロパティを追加」
3. 以下を追加：

| プロパティ | 値 |
|-----------|-----|
| `GEMINI_API_KEY` | あなたのGemini APIキー |
| `TAVILY_API_KEY` | あなたのTavily APIキー |

### 4. 実行

1. `main.gs` を開く
2. 関数を `main` に選択
3. 「▶ 実行」をクリック
4. 初回は権限承認が必要

## 処理フロー

```
[Step 1] データ取得
    ↓ スプレッドシートから記事リストを取得
[Step 2] 選別フェーズ
    ↓ Gemini APIで重要度スコアリング・カテゴリ分類
[Step 3] 調査フェーズ
    ↓ Tavily Extract APIで本文取得
[Step 4] 執筆フェーズ
    ↓ Gemini APIで各記事を300文字に要約
[Step 5] 出力フェーズ
    ↓ Googleドキュメントに出力
```

## 出力例

生成されるドキュメント名: `週刊AIニュース_2026-01-02`

```markdown
# 文章生成AI・検索AI・AIエージェント

## ChatGPTが新機能を発表、マルチモーダル対応が強化
OpenAIはChatGPTの新機能を発表した。今回のアップデートでは...
(https://example.com/article1)

## Gemini 2.0、日本語対応を開始
Googleは生成AI「Gemini」の最新版の日本語対応を開始した...
(https://example.com/article2)

# 画像・動画生成AI・音声生成AI

## Midjourney V7、驚異のリアリズムを実現
...
```

## テスト関数

- `testFilterOnly()` - 選別フェーズのみ実行（API呼び出し確認用）
- `testTavilyExtract()` - Tavily API単体テスト
