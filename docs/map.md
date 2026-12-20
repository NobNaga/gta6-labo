# 攻略マップの運用

[日本語マップ](https://gta6labo.com/ja/map/) と [英語マップ](https://gta6labo.com/en/map/) は同じ地点データを使います。日英でチェックを共有します。チェックはブラウザ内の `gta6labo:map:checked` に地点IDの配列として保存されます。ブラウザのサイトデータを消去すると、保存したチェックも消えます。

## 記事・図鑑からのリンク

- [水中の発見物](https://gta6labo.com/ja/map/?group=underwater) のように、記事からは `/ja/map/?group=underwater` にリンクします。英語記事は先頭を `/en/` にします。カテゴリは [マップ画面](../src/components/Map.astro) の categories から選びます。
- 特定地点を開くには、マップでピンを選んだときの URL を使います。例は [水中の発見物の1地点](https://gta6labo.com/ja/map/?group=underwater&pin=underwater-001) です。記事用のURLから検索語や個人的な絞り込み条件を外してください。
- [車両の例](https://gta6labo.com/ja/map/?group=vehicle&item=vitello) と [武器の例](https://gta6labo.com/ja/map/?group=weapon&item=bat) は、それぞれの図鑑のIDを使います。図鑑と同カテゴリ・同名の地点はビルド時に結びつきます。別表記は [mapData.ts](../src/mapData.ts) の spellings で対応します。年式、標準モデルと特別仕様、依頼中のみの対象を区別してください。名前だけで対応を決められない場合はリンクを追加しません。
- 地点は報告例です。常時出現や実機での確認を保証しません。地名は掲載している町のうち最も近いものを使った目安です。日本語の補足は [mapLabels.ts](../src/mapLabels.ts) にまとめています。

## アイコンの追加

地図と一覧のアイコンは [mapClient.ts](../src/mapClient.ts) の `symbols` と `symbolKey` で共通管理します。24×24 の SVG パスを独自に描き、角丸の背景色とシルエットを指定します。ゲーム画面で確認できる施設は同じモチーフと配色に寄せます。塗装店と改造店のようにカテゴリ内で記号が分かれる場合は、地点の `type` で切り替えます。ガレージの所有状況など、ゲームと連携していない情報を示す印は付けません。

追加後はスマホ幅で地図と一覧の両方を確認します。同じ記号が集まると件数が右上に重なり、異なる記号が混ざると件数だけが表示されます。チェック済みの印、選択中の白い照準も確認してください。

## データと権利表示

地図データは [Open GTA 6 Map（fbritoferreira）](https://github.com/fbritoferreira/gta6/tree/3524ee3cd83e498661b2cdd117847ae01b684bd8) の [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 公開版を利用しています。地点の抽出・再分類、日本語表示、座標の量子化、配色・描画の変更を行いました。ページのクレジット、変更表示、ライセンスリンクと [Leafletの著作権表示](../public/licenses/leaflet.txt) を維持します。ゲーム画像や他サイトの地図タイル・アイコンは取り込みません。

2026年12月20日の初期版は10カテゴリ、2,242地点です。依頼専用の Vehicle request と版限定のフラグが付いたものは除外しました。施設や車両は同じ名前で複数の場所に出現します。地点数をゲーム内の収集対象の総数として紹介しません。収集率は総数・対象を照合した水中の発見物33件だけに表示します。チェックはプレイヤーの自己申告で、ゲーム全体の達成度とは別に扱います。

## 更新手順

1. [取り込みスクリプト](../scripts/import-map.mjs) の revision の GitHub 版から `public/data/` にある locations.json、land.json、roads.json を作業用の同じディレクトリに保存します。普段のビルドは外部サイトへの接続不要です。
2. 新版に切り替える場合はライセンス、カテゴリ、IDの継続性、位置の変更、版・依頼条件を調べ、承認できるデータの revision と SHA-256 を更新します。既存IDが別の地点を指さないようにします。ID変更時はチェック状態を移行してください。
3. リポジトリのルートから `node scripts/import-map.mjs <保存したディレクトリ>` を実行します。生成される [points.json](../src/data/map/points.json) と terrain.bin は対で更新します。地図は一辺1,024単位で、左上を原点として右・下が正です。
4. `npm run check` で重複ID、範囲外の座標、カテゴリ、収集対象数、リンクを検査します。日英で全域・拡大・検索・重なったピン・図鑑往復・チェック解除・再読み込み・未収集表示を確認します。収集率を追加するときは、総数に加えて個々の地点の対応と重複を確認します。
