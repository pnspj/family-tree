# かけいず（family-tree）

子供に家族・親戚のつながりを教えるための、ブラウザーだけで動く家系図エディタです。
データはブラウザー内（IndexedDB）にだけ保存され、外部には送信されません。

**▶ アプリを開く：https://pnspj.github.io/family-tree/**

インストールは不要で、パソコンやスマホのブラウザーで開くだけで使えます。見本の家族は、同意なしですぐに試せます。自分の家系図を作り始めるとき（と規約の改定時）に、成人の方（お子さまが使う場合は保護者の方）が利用規約・免責事項とプライバシーポリシーに同意します。同意するまで、ブラウザーには何も保存しません。

## 主な機能

- **みる**：カードを押すと、その人から見た続柄に切り替わる
- **クイズ**：「〇〇から見て『おばあさん』はどの人？」「〇〇は〇〇の何？」に答えて得点を競う（もんだい）。名前・続柄を隠して、1枚ずつめくる当てっこもできる（カードめくり）
- **へんしゅう**：人物の登録・編集、親・配偶者・子・きょうだいの追加、つながりの修正
- 表示文字の切り替え（かんじ／ふりがな／ひらがな）と、家庭ごとの呼び方（パパ・ばあば など）
- メニューで表示を切り替え：続柄、父方・母方、遠い関係の「〜の〜」表示、生年・年齢、性別の色、呼び名、旧姓
- 家系図のドラッグ・拡大縮小、矢印キー・Home・End でのカード移動
- 印刷（A4/A3、名前や続柄を空欄にした書きこみプリント）、SVG/PNG での保存
- JSON での書き出し・読み込み（控え、端末の間の移動、家族・親族への受け渡しに使う。どちらも短い注意を確認してから操作）
- サンプルの家族：はじめは7人の小さな家族。メニューの「サンプルを開く」から、27人の大きな家族（再婚などを含む）も選べる
- 「使い方」のページ（メニューまたは `#help`）：家族の追加、基準の切り替え、家族への共有のしかた
- 「このアプリについて」のページ（メニューまたは `#about`）：コンセプトと機能の紹介。見本の家族で続柄の切り替え・ひらがな表示・隠すクイズを試せる（保存しない）。初回はこのページが開き、「はじめる」で開始画面に進む
- [仕組みと注意のページ](app/public/guide.html)：アプリの仕組み、個人情報の守り方、家族に渡すときの注意を、図とふりがな付きで説明（子供の学習教材にもなる）。注意書きの本文はこのページに集約し、ほかの画面は要約とリンクだけにする

## 構成

| ディレクトリ | 内容 |
|---|---|
| `app/` | アプリ本体（Vite + Preact + TypeScript）。`src/core` はデータ・続柄判定・編集操作、`src/layout` は配置計算、`src/ui` は画面 |
| `app/public/` | 静的ページ（仕組みと注意、利用規約、プライバシーポリシー）。`tools/` のスクリプトで生成 |
| `docs/` | 設計書（[データモデルと続柄マスター](docs/data-model.md)） |
| `tools/` | 静的ページの生成スクリプトと、「このアプリについて」で使う画像の撮影スクリプト |
| `.github/workflows/` | テスト・ビルドと GitHub Pages への公開 |

## 開発

Node.js 22 以上を使います。

```bash
cd app
npm install
npm run dev       # 開発サーバー
npm test          # テスト
npm run build     # 型チェックのうえ app/dist に出力
npm run preview   # ビルド結果をローカルで確認
```

| スクリプト | 用途 |
|---|---|
| [tools/build_guide.py](tools/build_guide.py) | 仕組みと注意のページ（`app/public/guide.html`）を生成：`python3 tools/build_guide.py` |
| [tools/build_legal.py](tools/build_legal.py) | 利用規約・プライバシーポリシーを生成：`python3 tools/build_legal.py` |
| [tools/capture_form.mjs](tools/capture_form.mjs) | 編集画面の画像（`app/src/assets/person-form.png`）を見本の家族から撮り直す（開発サーバーと Playwright が必要） |
| [tools/capture_og.mjs](tools/capture_og.mjs) | リンク共有時のプレビュー画像（`app/public/og.png`）とホーム画面用アイコン（`apple-touch-icon.png`）をサンプルの家族から作り直す（開発サーバーと Playwright が必要） |

## 公開

- GitHub Pages：[.github/workflows/deploy.yml](.github/workflows/deploy.yml) が main への push でテスト・ビルドして公開します（リポジトリ設定の Pages > Source は「GitHub Actions」）。
- main は保護されており、変更はプルリクエスト経由でマージします。PR ごとにテストとビルド（`build`）が走り、成功しないとマージできません。

## 利用規約・プライバシーポリシー・ライセンス

- [利用規約・免責事項](app/public/terms.html)、[プライバシーポリシー](app/public/privacy.html)：改定するときは、[tools/build_legal.py](tools/build_legal.py) の `VERSION` と [app/src/legal.ts](app/src/legal.ts) の `TERMS_VERSION` を同じ日付に上げ、`TERMS_CHANGE`（再同意の画面に出す、おもな変更）を書き換えてください（利用者に再同意を求めます。食い違いはテストで検出します）。
- 文面は一般的な内容をもとにした下書きです。広く公開する前に専門家の確認を受けることを想定しています。
- ソースコードは [MIT ライセンス](LICENSE) です。利用規約は、運営者が公開するアプリの利用に適用されます。

## 注意

書き出した家族データ（JSON）は個人情報です。リポジトリにはコミットしないでください（`.gitignore` で `family-tree-*.json` を除外しています）。
