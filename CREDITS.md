# 素材とライセンス

- 3D 描画は [Three.js](https://threejs.org/) r180 を使用。配布物に [MIT ライセンス](public/three-license.txt) を収録。
- 月面は [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) の LROC カラーマップ。NASA’s Scientific Visualization Studio, Ernie Wright, NASA/GSFC/Arizona State University。解像度・形式を変更し、シェーダー内で投影と色調を調整。
- 天の川は [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) の銀河座標系プレビュー。NASA’s Scientific Visualization Studio, Ernie Wright, Gaia team/ESA。ゲーム内の星粒、雲、月光、大気は手続き的に合成。夜空の方位と月の大きさは演出によるもの。
- 砂と岩には Poly Haven の [Sand 02](https://polyhaven.com/a/sand_02)（Charlotte Baglioni）、[Rock 06](https://polyhaven.com/a/rock_06)（Rob Tuytel）を使用。[CC0](https://polyhaven.com/license) 素材を WebP に変換し、砂紋や毛並みの表現にも利用。
- 建物と日記の質感には Poly Haven の [Damaged Plaster](https://polyhaven.com/a/damaged_plaster)（Amal Kumar）、[Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks)（Dimitrios Savva 撮影、Rico Cilliers 加工）、[Rusty Corrugated Iron](https://polyhaven.com/a/rusty_corrugated_iron)（Charlotte Baglioni）を使用。[CC0](https://polyhaven.com/license) 素材を 768 px の WebP に縮小変換。
- 題字は Yuji Boku、本文は Shippori Mincho。使用文字を抜き出し WOFF に変換。SIL Open Font License 1.1 の [Yuji](public/yuji-license.txt) と [Shippori Mincho](public/mincho-license.txt) のライセンスを同梱。
- タイトルの一枚絵は OpenAI の画像生成、鼻息と咆哮は OpenAI Sound を用いて本作用に生成し、WebP と MP3 に圧縮。風、砂と床板の足音、金属音、紙をめくる音、ノック、テープの雑音、衝撃音は Web Audio API で合成。
- ラクダ頭部・胴は楕円体を組み合わせた陰関数から三角形メッシュを作成。座標を 0.1 mm 単位の符号付き整数に量子化。首、脚、手綱、衣装、人物、観測所の三棟と家具、ランタン、砂丘、アリジゴクはゲーム内で生成。
