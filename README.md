# GTA6 Labo (gta6labo.com)

GTA6（Grand Theft Auto VI）の攻略まとめサイト。日英対応の静的サイト（Astro）。
非公式ファンサイトであり、Rockstar Games / Take-Two Interactive とは関係ありません。

## 開発

- `npm install` で依存関係を入れる
- `npm run dev` で開発サーバー
- `npm run build` で `dist/` に静的ファイルを生成

## 記事の追加

- 日本語: `src/content/ja/<slug>.md`（正本）
- 英語: `src/content/en/<slug>.md`（同じslugで対訳）
- frontmatter: title / description / pubDate / category（basics, howto, missions, system, collectibles, news）/ sources（出典リンク）

運用ルールと引用ルールは `docs/` を参照。
