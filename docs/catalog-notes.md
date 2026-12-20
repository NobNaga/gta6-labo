# GTA6 Labo 図鑑の初期データと画像制作メモ

2026年12月19日の初期登録時に参照した公開資料と、車両イラストの生成プロンプトをまとめました。公開サイトには参考値であることを表示し、競合サイトへのリンクや画像は掲載していません。[図鑑運用ガイド](catalog.md) に追加手順があります。

## 2026年12月20日追加分

Museの追加分とランチャー3種の整理を含め、車両43種と武器73種を登録しました。全モデルを網羅した件数ではありません。

- ランチャーの価格と性能は [GTA Playbook](https://gtaplaybook.com/gta6/guides/buying-weapons-and-ammo/) と [GTA6 Wikiの比較表](https://gta6wiki.eu/items/hauners-h-at/) を照合しました。装弾数は順に Boomer 1発、GLR40 6発、H-AT 1発です。

- 車両のクラスと4項目の参考値は [GTA6Hype](https://www.gta6hype.com/vehicles/) のモデルと年式を照合しました。自転車、ヘリなど、同じ尺度で比較できない欄は空欄です。
- 警棒・ナイフ類の通常価格は [GTA Point](https://gtapoint.com/gta-6-weapons-list-stats-prices-where-to-buy/) の店舗情報を参照しました。武器の場所と地図のリンクは [Open GTA 6 Map](https://github.com/fbritoferreira/gta6/tree/3524ee3cd83e498661b2cdd117847ae01b684bd8) の地点データを要約・照合しています。[地図の運用](map.md) に従い、別モデルや限定版には基本モデルの値を転記しません。

## 初期の登録範囲と注意点

車両18種、武器20種の抜粋です。実機検証はしていません。性能値は各メニューの評価値を基にした攻略資料の参考値で、実測速度、実ダメージ量、距離ではありません。地域・進行状況・バージョンで変わりうる場所や価格は例として扱います。装弾数や価格は改造や割引を除いた値を優先しています。空欄は未確認または対象外です。

照合先は編集時の確認に使います。記事や図鑑にリンクを転載する際の判断は[出典ポリシー](operations.md)に従ってください。

## 車両の照合先

- 乗り物の名称、陸上車両の速度、加速と路面別の扱いやすさは [GTA6Hype](https://www.gta6hype.com/vehicles/) と [GTA Forever](https://gtaforever.com/gta-6/vehicles/best/) を参照しました。
- SUVは [LeonidaPedia](https://www.leonidapedia.wiki/vehicles/class/suvs) と [All Things How](https://allthings.how/gta-6-best-all-around-car/) も参照しました。
- 水上・航空機の名称と手がかりは [Guías GTA 6](https://guiasgta6.com/en/vehicles/gta-6-planes-helicopters-boats-models/) で確認しました。陸上車両用の数値は適用しません。
- スポーツカーなどの場所は [gta.guide](https://gta.guide/gta-6/guides/randy-wish-list-cars) の依頼中の例を含みます。常時出現する保証はありません。

## 武器の照合先

- 価格・性能は [GTA Playbook](https://gtaplaybook.com/gta6/guides/buying-weapons-and-ammo/) と [GTA Point](https://gtapoint.com/gta-6-weapons-list-stats-prices-where-to-buy/) を中心に、100点表記は10点換算して照合しました。
- 価格や入手先の補足には [KeenGamer](https://www.keengamer.com/articles/guides/gta-6-all-weapons-list-and-how-to-get-them/) と [MyGamepadTester](https://mygamepadtester.com/blogs/gta-6-weapons-list) を使いました。
- [LITOP](https://www.litop.org/guides/weapons.html) など一部の資料で数値に差があります。特に装弾数や射程は同じモデル・標準仕様・同一の版で再確認してから追記してください。

## 画像

車両は内蔵画像生成ツールで一枚のイラストシートを作成し、各枠をWebPで出力しました。下表の各リンクから、切り出した画像を確認できます。武器は独自のSVG記号を使用しています。[公開サイトで使う素材一覧](../public/assets/catalog/)

| 原画の段 | 左 | 右 |
| --- | --- | --- |
| 1 | [スーパーカー](../public/assets/catalog/super.webp) | [スポーツカー](../public/assets/catalog/sports.webp) |
| 2 | [SUV](../public/assets/catalog/suv.webp) | [バイク](../public/assets/catalog/bike.webp) |
| 3 | [ヘリ](../public/assets/catalog/heli.webp) | [飛行機](../public/assets/catalog/plane.webp) |
| 4 | [ボート](../public/assets/catalog/boat.webp) | [マッスルカー](../public/assets/catalog/muscle.webp) |

### 車両シートの生成プロンプト

One single high-quality 2-column by 4-row editorial illustration sprite sheet, 8 panels, OVERALL PORTRAIT CANVAS 4:5. EXACTLY two columns and four rows, evenly sized with perfectly aligned borders at 50% of the width and 25%,50%,75% of the height. NO lines, gaps, gutters or frames between the 8 panels. Fill edge to edge. Each individual tile is landscape 8:5. Each tile depicts one different isolated SUBJECT in its own miniature illustrated environment, big and completely visible with ~14% clear padding on every edge so separate crops remain clean. Highly stylized graphic screen-printed digital illustration for a stylish tropical night-time game guide. Graphic, simplified near-black midnight navy silhouettes with sharp rim lighting, chunky graphic highlights in coral pink and bright aqua, cinematic low-angle lighting, halftone textures. Each panel has an atmospheric tropical Miami-inspired silhouette of distant palms and buildings in the background, a large graphic warm coral striped setting sun on the right and a saturated purple to dark indigo dusk sky. Dark navy foreground. Restrained and sophisticated consistent art direction across all eight tiles. These are generic FICTIONAL CATEGORY illustrations, absolutely no brands, no identifiable game designs, no logos, no text, no type, no symbols, no letters, no people, no interface, no labels or watermarks. Keep the edges clean for slicing. An illustrated transportation catalog. Each tile is a striking vintage sunset postcard showing ONE vehicle from dynamic front-side three-quarter perspective. Vehicles should be the main focus. Reflecting neon light on the ground. EXACT panel order, left to right. ROW 1: left, a wedge-shaped low modern angular exotic supercar with rear wing. right, an elegant classic round-headlight sports coupe. ROW 2: left a tall rugged boxy off-road SUV. right a sport motorcycle viewed from the side, no rider. ROW 3: left a light helicopter in flight seen from side, right a small private business jet flying above the skyline. ROW 4: left a sleek speedboat planing over turquoise waves. right an iconic classic American 1970s muscle car with hood scoop. No passengers, no signage. Make all eight vehicles distinct.
