# 実装計画：ニュースフィルタリングの強化

意図しないニュースの混入を防ぎ、情報の質を高めるため、以下の3重のフィルタリング機能を実装します。

## 1. フィルタリングルールの詳細

### A. NGキーワードによるフィルタリング (タイトル)
以下の単語がタイトルに含まれる場合、その記事を除外します。
> グラビア, アイドル, 写真集, 美人, 可愛すぎ, 容疑者, 逮捕, 送検, 殺害, 遺体, 出没, 事故, 速報, 優勝, 敗れる, 試合, 監督

### B. NG配信サイト（ソース）によるフィルタリング
以下のメディア（`source` 名）からの記事を除外します。
> ｄメニューニュース, MSN, au Webポータル, ナタリー, 매일경제, 株式会社SHIFT AI, リセマム, ライブドアニュース, マイナビニュース, ニコニコニュース, スポニチ Sponichi Annex, VOI.id, Vietnam.vn, Việt Báo, Togetter, TIKR.com, The National Law Review, The Japan Times Alpha Online, thainow.jp, Sustainable Japan, RBB TODAY, PR TIMES, portalcripto.com.br, newspicks.com, Mix Vale, jetstream.blog, ig.com, IBM, HelenTech, fujitv.co.jp, footboom1.com, Excite エキサイト, ENCOUNT, Cryptopolitan, Chosunbiz, biggo.jp, Ameba News [アメーバニュース], ABEMA TIMES

### C. タイトル前方一致による重複削除
*   タイトルの**最初の15文字**を抽出し、既に取得済みのタイトルの前方15文字と一致する場合は重複とみなして除外します。
*   これにより、同じニュースが異なるURLや微細なタイトルの違いで複数回登録されるのを防ぎます。

## 2. 実装方針

### [スクリプト]
#### [MODIFY] [weekly_ai_news_fetcher.js](file:///Users/apple/Documents/Cursor/週刊AIのニュース/docs/weekly_ai_news/weekly_ai_news_fetcher.js)
*   設定項目として `IGNORE_KEYWORDS` と `IGNORE_SOURCES` を定義。
*   `fetchAndAppendNews` 内に以下の判定処理を追加：
    1.  `source` が `IGNORE_SOURCES` に含まれているかチェック。
    2.  `title` に `IGNORE_KEYWORDS` のいずれかが含まれているかチェック。
    3.  `title.substring(0, 15)` が既存のタイトルパターンの集合に含まれているかチェック。

## 3. 検証計画

### 確認項目
*   「堂本兄弟」や「楽天モバイル（ライブドアニュース）」のような記事が弾かれること。
*   同じニュースソースでも、タイトルが15文字以上重複する「まとめ記事」や「転載記事」が排除されること。
