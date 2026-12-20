# GTA6 Labo (gta6labo.com)

GTA6（Grand Theft Auto VI）の攻略まとめサイト。日英対応の静的サイト（Astro）。
非公式ファンサイトであり、Rockstar Games / Take-Two Interactive とは関係ありません。

## 開発

- `npm install` で依存関係を入れる
- `npm run dev` で開発サーバー
- `npm run build` で `dist/` に静的ファイルを生成

## 記事の追加

図鑑・地図の更新方法は [図鑑の運用](docs/catalog.md) と [攻略マップの運用](docs/map.md) にまとめています。
記事に場所を添える場合は [Muse向けの記事内マップ](docs/map.md#muse向けの記事内マップ) を参照してください。

[新規記事ガイドとコーディング規約](docs/design-principles.md) と [記事テンプレート](docs/article-template.md) を参照してください。

- `src/content/ja/<slug>.md` と `src/content/en/<slug>.md` に同じファイル名で追加します。
- 新規原稿は `draft: true` で作成し、`npm run dev` で下書きを確認します。
- `npm run build` と `npm run preview` で公開用ページを確認できます。下書きは本番ビルドから除外されます。
- [運用ルール](docs/operations.md) に沿って記事の公開は担当者に一任し、公開後に報告します。
