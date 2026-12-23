# 攻略マップの運用

[日本語マップ](https://gta6labo.com/ja/map/) と [英語マップ](https://gta6labo.com/en/map/) は同じ地点データを使います。日英でチェックを共有します。チェックはブラウザ内の `gta6labo:map:checked` に地点IDの配列として保存されます。ブラウザのサイトデータを消去すると、保存したチェックも消えます。

## ピンの日本語名（Muse向け）

[points.json](../src/data/map/points.json) の `pins` 配列で、対象の `id` と `name` を照合してから、同じ地点に任意の文字列 `alias` を追加します。別の対応表は不要です。例として `bank-026` は `"name":"Sinfrontera National Bank","alias":"シンフロンテラ銀行"` です。ID・座標・英語名はそのまま残します。

- 日本語版では車両・武器の図鑑に一致する場合は図鑑の日本語名を優先し、ほかは地点の `alias` を使います。省略時や空欄時は従来の自動訳や英語名を使います。金庫などの専用表示は従来どおりです。
- 英語版では英語名を表示します。マップ内検索では日英どちらのページでも英語名と採用された日本語名を検索できます。
- `npm run check` で日英のマップに名前が反映されたか確認できます。元地図を再取り込みすると `points.json` は再生成されるため、独自に追加した地点と日本語名が消えていないか差分を確認します。

## 建物の目印と入口（Muse向け）

[placeHints.json](../src/data/map/placeHints.json) に地点IDをキーとして登録します。攻略マップと記事の埋め込み地図で共通です。ピンを開くとすぐに表示されるので、現地で迷った人が一目で読める長さにします。

```json
{
  "bank-026": {
    "reference": { "name": ["テケスタ駅", "Tequesta Station"], "x": 483.7, "y": 550.2 },
    "landmark": ["正面の広い階段とSNBのロゴ", "Wide steps and SNB logo"],
    "entrance": ["正面が工事中なら側面のガラス扉へ。通常は施錠されています。", "Front closed? Use the glass side doors (locked)."]
  }
}
```

- `landmark` は建物の目印、`entrance` は入口と利用条件です。少なくとも一方を記入し、未確認の項目は省略します。各項目は日本語、英語の順です。特定の進行度で扉が変わるときは、工事中など現地で分かる条件を優先してください。
- `reference` は任意です。駅など別の目印の位置を同じ地図座標で確認できた場合だけ、日英の名称と座標を登録します。選択中に金色の点で示し、そこから見たピンの方角を自動計算します。混雑時や縮小時はラベルが隠れることがあります。入口の推測位置やピン自身の座標は入れません。
- テケスタ駅の座標は [Open GTA 6 Map の locations.json](https://github.com/fbritoferreira/gta6/blob/3524ee3cd83e498661b2cdd117847ae01b684bd8/public/data/locations.json) の `public-transport-036` を使用しています。コミュニティ報告に基づく目印です。銀行の入口は [関連記事](../src/content/ja/sinfrontera-bank-glitch.md) と照合します。
- 登録後に `npm run check` を実行し、日英のピン詳細と埋め込み地図を確認してください。地図内では目印の名前や説明も検索できます。

## Muse向けの記事内マップ

場所を案内する段落・手順・表の**直後**に、下の例から必要な1行を書きます。前後に空行を入れ、行頭から書きます。箇条書きの途中や表のセルには入れません。日英で同じIDを使い、角括弧内の見出しだけを翻訳します。地点数は自動表示されます。

### 同じ種類のお店や収集物を探す

```md
::map[買い取り業者を探す]{group="fence"}
```

```md
::map[Find a fence]{group="fence"}
```

| 探す場所 | group |
| --- | --- |
| 銀行（小規模店を含む） | `bank` |
| 通常のATM / 牽引できるATM | `atm` / `towatm` |
| コンビニ / 武器店 | `store` / `ammo` |
| 質屋・買い取り業者 | `fence` |
| 給油所 / ガレージ | `gas` / `garage` |
| ペイ＆スプレーのみ / 改造店のみ / 両方 | `spray` / `modshop` / `repair` |
| 水中の発見物 / 隠しパッケージ | `underwater` / `package` |

ほかは [カテゴリ一覧](../src/data/map/categories.json) の各行先頭のIDを使います。通常のカテゴリに加えて `spray` と `modshop` が指定できます。`all` と `shops` は攻略マップの一覧用です。銀行の全地点を金庫室の対象として紹介したり、売却先の一覧で買取価格や対象品を保証したりしないでください。

### 目的地が1か所に決まっている

攻略マップでピンを選択し、URLの `pin=` の値を使います。店名と町名を照合し、同名の支店を取り違えないようにします。確かな位置が分からないときは、無理にピンを付けません。

```md
::map[カフェ・オルキデア]{pin="cafe-takeout-089"}
```

1行につき `group` または `pin` のどちらか一方を、半角の二重引用符で囲みます。表示名は短いプレーンテキストにします。位置が攻略に必要な箇所だけで使い、同じ地図を繰り返し置きません。HTML、画像、緯度経度の指定は不要です。

### 公開前の確認

- [スタッシュバッグの記事](../src/content/ja/stash-bag-guide.md) と [銀行の記事](../src/content/ja/bank-vault-robbery.md) が記入例です。ミッションの場所はネタバレ保護の内側に置きます。
- 見出しを押すとミニマップが開きます。ピンを選び「攻略マップで開く」で同じ地点が開くことを日英で確認します。現在地の指定とチェックは共通です。ミニマップの点線は直線方向の目安です。
- 地点の「関連攻略」は公開記事の地図指定から自動生成されます。地点指定はそのピン、カテゴリ指定はその全地点が対象です。ネタバレのある記事は警告を表示し、移動先で本文を開くか選べます。逆引きのために別ファイルを編集する必要はありません。
- `npm run check` で記事本文、地点ID、カテゴリ、リンクを確認します。下書きは `npm run dev` で表示を確認します。

## 記事・図鑑からのリンク

- [水中の発見物](https://gta6labo.com/ja/map/?group=underwater) のように、記事からは `/ja/map/?group=underwater` にリンクします。英語記事は先頭を `/en/` にします。カテゴリは [カテゴリ一覧](../src/data/map/categories.json) の各行の先頭にあるIDを使います。
- 特定地点を開くには、マップでピンを選んだときの URL を使います。例は [水中の発見物の1地点](https://gta6labo.com/ja/map/?group=underwater&pin=underwater-001) です。記事用のURLから検索語や個人的な絞り込み条件を外してください。
- [車両の例](https://gta6labo.com/ja/map/?group=vehicle&item=vitello) と [武器の例](https://gta6labo.com/ja/map/?group=weapon&item=bat) は、それぞれの図鑑のIDを使います。図鑑と同カテゴリ・同名の地点はビルド時に結びつきます。別表記は [mapData.ts](../src/mapData.ts) の spellings で対応します。年式、標準モデルと特別仕様、依頼中のみの対象を区別してください。名前だけで対応を決められない場合はリンクを追加しません。
- 地点は報告例です。常時出現や実機での確認を保証しません。地名は掲載している町のうち最も近いものを使った目安です。日本語の補足は [mapLabels.ts](../src/mapLabels.ts) にまとめています。

## 現在地と周辺検索

[店舗・施設](https://gta6labo.com/ja/map/?group=shops) は30カテゴリ、1,444地点です。記事では [銀行](https://gta6labo.com/ja/map/?group=bank)、[ATM](https://gta6labo.com/ja/map/?group=atm)、[牽引可能なATM](https://gta6labo.com/ja/map/?group=towatm)、[コンビニ](https://gta6labo.com/ja/map/?group=store) などへ直接リンクできます。通常のATMと牽引可能なATMには位置が重なる報告があります。合算して台数を記載しないでください。ATM等の番号はマップ内で区別するための登録IDです。

「現在地を指定」から地図をタップ、長押し、または「中心に設定」でゲーム内の位置を指定します。「近い順」は表示範囲外を含む全検索結果を指定位置からの直線距離で並べ、最初に近い4地点が収まるように表示します。北が上です。点線は目的地の方向を示します。道順、移動時間、実測距離、現在のゲーム状況は取得しません。現在地は端末のGPSを使わずブラウザ内の `gta6labo:map:position` に保存し、「解除」で削除します。共有URLに現在地は含めません。

施設の追加時はカテゴリ一覧の `places` が true のセクションで、ID、日本語名、英語名、元データのtypeを順に指定し、アイコンも追加します。更新後は日英で現在地の変更・解除・復元、絞り込み後の順序と方角、地図の移動中に現在地が変わらないことを確認します。

## アイコンの追加

地図と一覧のアイコンは [mapClient.ts](../src/mapClient.ts) の `symbols` と `symbolKey` で共通管理します。24×24 の SVG パスを独自に描き、角丸の背景色とシルエットを指定します。ゲーム画面で確認できる施設は同じモチーフと配色に寄せます。塗装店と改造店のようにカテゴリ内で記号が分かれる場合は、地点の `type` で切り替えます。ガレージの所有状況など、ゲームと連携していない情報を示す印は付けません。

追加後はスマホ幅で地図と一覧の両方を確認します。同じ記号が集まると件数が右上に重なり、異なる記号が混ざると件数だけが表示されます。チェック済みの印、選択中の白い照準も確認してください。

## 収集と金策の更新

- [収集管理](https://gta6labo.com/ja/progress/) は [収集ガイド](../src/content/ja/collectibles-intro.md) と [GTAtlasの条件一覧](https://gtatlas.app/ja/checklist) で照合した11項目が対象です。数値は各目標への進捗です。全体の達成率として合算しません。カードは完成セット数で入力します。水中33件だけ地図のチェックを集計し、残りは手入力です。特にフラミンゴは地図132地点と報告総数125個に差があるため、自動連携しません。
- [金策計算](https://gta6labo.com/ja/money/) は [金策ランキング](../src/content/ja/money-ranking.md) の店舗・車売却と銀行の見込み額を使います。金額が変わったら日英の記事と `src/pages/[lang]/money.astro` を照合してください。繰り返しの条件が不明な初回限定報酬は回数計算に使いません。
- [引き継ぎ](https://gta6labo.com/ja/saved/) は同じ記録を二重に足しません。手入力は項目ごとに大きい方を残します。編集時は地点ID、収集項目のキー、記事IDを維持します。追加したカテゴリや攻略ツールを横断検索に出す設定は [検索候補](../src/searchDirectory.ts) にあります。

## データと権利表示

地図データは [Open GTA 6 Map（fbritoferreira）](https://github.com/fbritoferreira/gta6/tree/3524ee3cd83e498661b2cdd117847ae01b684bd8) の [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 公開版を利用しています。地点の抽出・再分類、日本語表示、座標の量子化、配色・描画の変更を行いました。ページのクレジット、変更表示、ライセンスリンクと [Leafletの著作権表示](../public/licenses/leaflet.txt) を維持します。ゲーム画像や他サイトの地図タイル・アイコンは取り込みません。

2026年12月20日の店舗追加後は37カテゴリ、3,612地点です。依頼専用の Vehicle request と版限定のフラグが付いたものは除外しました。施設や車両は同じ名前で複数の場所に出現します。地点数をゲーム内の収集対象の総数として紹介しません。収集率は総数・対象を照合した水中の発見物33件だけに表示します。チェックはプレイヤーの自己申告で、ゲーム全体の達成度とは別に扱います。

### 地図の配色と目印

- 通常地図と記事内地図の左上にある太陽・月のボタンで昼間と夜間を切り替えます。初期表示は夜間です。設定はこのブラウザの `gta6labo:map:theme` に保存し、日英共通で使用します。記事の背景設定とは独立しています。地図の上は常に北です。
- 浅瀬183件、市街地217件、舗装地4件、公園216件、砂地242件を [surface.bin](../src/data/map/surface.bin) にまとめました。舗装地は市街地と同色です。道路は種類と倍率によって描き分けます。道幅は見やすさのための表現で、実際の幅を示しません。
- [landmarks.json](../src/data/map/landmarks.json) の139件は方角をつかむための目印です。広域では空港など、拡大すると駅・警察署・病院・給油所などが表示されます。小さな点と名前だけを描き、選択ピンやラベルに重なる場合は省略します。検索や収集の件数には加算しません。金色の目印は上記の `placeHints.json` で指定したものです。
- 目印は同じ版の [locations.json](https://github.com/fbritoferreira/gta6/blob/3524ee3cd83e498661b2cdd117847ae01b684bd8/public/data/locations.json) と [places.json](https://github.com/fbritoferreira/gta6/blob/3524ee3cd83e498661b2cdd117847ae01b684bd8/public/data/places.json) から抜粋・短縮・翻訳しています。目印を変更する場合は [抽出スクリプト](../scripts/import-landmarks.mjs) を編集し、`node scripts/import-landmarks.mjs <上記2ファイルのあるフォルダ>` で再生成します。通常の記事追加で再生成する必要はありません。

### 建物の輪郭

[同じ版の surface.json](https://github.com/fbritoferreira/gta6/blob/3524ee3cd83e498661b2cdd117847ae01b684bd8/public/data/surface.json) から `building` のみを抽出し、地形と同じ座標系に量子化した [buildings.bin](../src/data/map/buildings.bin) を配信します。拡大時（描画ズーム4以上）に読み込み、道路の下に描きます。2,634件の概略図形で、すべての建物は網羅していません。シンフロンテラ銀行のピンに重なる輪郭もないため、近くの別の輪郭を銀行として強調しないでください。

建物と地形の再生成は `node scripts/import-buildings.mjs <surface.jsonのパス>` で行います。この処理は `points.json` を変更しません。配布元を更新する際は、利用条件・道路との位置合わせ・図形数・SHA-256 を確認してください。

## 金庫と銀行の登録

### 同じ場所に金庫が2台ある場合

`alsoFree` は任意項目です。主となる金庫とは別に、同じ地点に番号不要の金庫がもう1台あると確認できた場合のみ、`"alsoFree": true` を付けます。例は `"safe-154": {"mode":"variable","alsoFree":true}` です。主金庫の分類と過去の番号は維持し、詳細欄にもう1台の案内を追加します。番号不要の1台だけなら `"mode":"free"` を使います。未確認なら省略します。`false` は使えません。

### ペリカンバレーの金庫と扉

[研究所の金庫](https://gta6labo.com/ja/map/?group=safe&pin=safe-070) は `safe-070` で番号は0072です。金庫内のメモが示す0212は [桟橋小屋の扉](https://gta6labo.com/ja/map/?group=safe&pin=hidden-package-331) 用です。登録済みのバッグの地点 `hidden-package-331` を金庫マップと固定番号の絞り込みにも表示し、★とチェックを共有しています。二重登録は不要です。記事には `::map[桟橋小屋の扉]{pin="hidden-package-331"}` が使えます。[照合資料](https://www.playstationtrophies.org/game/grand-theft-auto-6/guide/gta-6-how-to-open-the-safe-in-the-pelican-valley-outpost)

### 番号・金額・手がかり

金庫は [safeInfo.json](../src/data/map/safeInfo.json) に既存の地点IDで追記します。Open GTA 6 Map の説明から番号と現金報告を抽出し、日英の手がかりを要約しています。更新時は地点名・座標・建物内の位置を照合してください。番号は先頭の0を残すため文字列で登録します。情報がない項目は省略します。

- `fixed` は複数資料が一致する固定番号1件、`reported` は固定か不明な報告例です。`variable` は毎回現地確認が必要で、過去の番号は折りたたみます。店舗で番号の要否が未確認なら `onsite` を使います。
- `free` は番号不要、`clue` は手がかりあり、`required` は番号が必要で値は不明、`unknown` は番号の情報なしです。`note` は日本語と英語の順で同じ内容を記載します。Evergreen Cabin の7304は事前撮影が必要な2階の扉用で、金庫の固定番号には含めません。
- `cash` は金庫単体の現金報告額（ドル整数）です。範囲報告は下限を `cash`、上限を `cashMax` に入れます。高額の条件は下限が1,000ドル以上で、近い順以外は上限の降順です。宝石の換金額や建物全体の合計は除外します。銀行の強盗全体の見込み額は取り込み時に [bankTake.json](../src/data/map/bankTake.json) へ別に保存します。
- 記事では [高額金庫](https://gta6labo.com/ja/map/?group=safe&safe=high) や [固定番号](https://gta6labo.com/ja/map/?group=safe&safe=fixed) のURLを使えます。英語版は先頭を /en/ に変更します。掲載前に[日本語のランキング記事](../src/content/ja/best-safes-ranking.md) と [英語版](../src/content/en/best-safes-ranking.md) と照合してください。照合用の資料は [固定番号と変動の区別](https://www.gta6choices.com/questions/safe-codes)、[地点別コード](https://www.gta6heists.com/robberies/safe-codes)、[小屋の条件](https://www.videogameschronicle.com/guide/how-to-open-the-evergreen-cabin-and-get-the-tallaloko-knife-in-gta-6/) です。

## 更新手順

複数カテゴリは `?group=custom&groups=bank,safe,fence` の形式です。★は `?group=stars` で呼び出せます。★とチェックは別々にブラウザに保存し、お気に入り画面からバックアップできます。

[ルート定義](../src/mapRoutes.ts) は日英共通です。小屋の手順は [Evergreen Cabin攻略](../src/content/ja/evergreen-cabin-guide.md) の場所と入手順を照合し、収集とは独立して記録します。高額金庫と水中発見物は通常のマップとチェックを共有します。点線は直線での目安です。ルートを追加するときは地点ID、記事へのリンク、[検索候補](../src/searchDirectory.ts) も確認します。

1. [取り込みスクリプト](../scripts/import-map.mjs) の revision の GitHub 版から `public/data/` にある locations.json、land.json、roads.json を作業用の同じディレクトリに保存します。普段のビルドは外部サイトへの接続不要です。
2. 新版に切り替える場合はライセンス、カテゴリ、IDの継続性、位置の変更、版・依頼条件を調べ、承認できるデータの revision と SHA-256 を更新します。既存IDが別の地点を指さないようにします。ID変更時はチェック状態を移行してください。
3. リポジトリのルートから `node scripts/import-map.mjs <保存したディレクトリ>` を実行します。生成される [points.json](../src/data/map/points.json) と terrain.bin は対で更新します。地図は一辺1,024単位で、左上を原点として右・下が正です。
4. `npm run check` で重複ID、範囲外の座標、カテゴリ、収集対象数、リンクを検査します。日英で全域・拡大・検索・重なったピン・図鑑往復・チェック解除・再読み込み・未収集表示を確認します。収集率を追加するときは、総数に加えて個々の地点の対応と重複を確認します。
