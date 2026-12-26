# 日本語コラムの追加

攻略記事から独立した日本語の読み物です。第1回の[原稿](../src/content/column/no-extra-lives-in-real-life.md)を例にします。

1. `src/content/column/<slug>.md` に英小文字・数字・ハイフンのファイル名で原稿を作成します。公開URLは `/ja/column/<slug>/` です。
2. 冒頭に以下の項目を入れます。日付は公開日です。アイキャッチは16:9で `public/assets/fig-column<番号>-eyecatch.webp` に保存します。タイトル直下、一覧、トップ、SNSで共用するので本文には重ねて書きません。
3. 本文中の挿絵は `![画像の説明](/assets/fig-column002-example.webp)` のように前後を空行で囲んで置きます。説明は代替テキストで、キャプションにはなりません。調査メモや修正履歴は原稿に含めません。
4. 公開時に `draft: false` に切り替え、`npm run report`、`npm test`、`npm run build` で確認します。日付による予約公開機能はありません。下書きもGitに追加すればリポジトリからは読めます。公開前の素材はリポジトリの外で管理してください。

```yaml
---
title: コラムのタイトル
description: 一覧とSNSに使う紹介文
pubDate: 2026-12-26
image: /assets/fig-column002-eyecatch.webp
imageAlt: アイキャッチの説明
draft: true
---
```

公開分は日付の新しい順で[コラム一覧](https://gta6labo.com/ja/column/)に表示され、先頭の1件だけが日本語トップ下部に載ります。同日はファイル名順です。メニュー末尾からも一覧を開けます。英語への切り替え先は英語トップです。攻略の最新順・人気順・サイト内検索には入りません。公開URLはサイトマップに自動で入ります。
