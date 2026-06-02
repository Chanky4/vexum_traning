# 講義音声ノートAI (Lecture Audio Note AI)

大学の講義や自習の録音音声を入れると、自動で「文字起こし」「3行要約」「箇条書き要点」を作ってくれるスマートフォン対応Webアプリです。

フロントエンド（HTML/CSS/JavaScript）のみで構成されており、ローカル環境で直接動かすことも、GitHub Pages等で簡単に公開することもできます。

## 🌟 主な機能
- **音声ファイル入力**: MP3, WAV, M4A などの音声ファイルに対応。
- **自動文字起こし**: Gemini API (`gemini-3.5-flash` / `gemini-1.5-flash`) を使った高精度な書き起こし。
- **自動要約・要点化**: 全文をもとに、3行の要約と3〜5点の箇条書き要点を生成。
- **ワンタップコピー**: 文字起こし結果や要約結果を個別に素早くコピー可能。
- **安全なAPIキー管理**: APIキーはブラウザの `localStorage` にのみ保存され、ソースコードやサーバー側には一切保存されません。
- **スマホ対応 (レスポンシブ)**: スマートフォンの画面幅に最適化されたモダンなデザイン。

## 🛠 技術スタック
- **構造**: HTML5 (セマンティックタグ)
- **デザイン**: Vanilla CSS (ダークモード対応、ガラスモルフィズム調UI)
- **ロジック**: Vanilla JavaScript (ES6+, Fetch API)
- **連携AI**: Gemini 3.5 Flash API (Google Generative AI REST Endpoint)

## 📂 フォルダ構成
```text
lecture-audio-note-ai/
├── README.md             # プロジェクト説明書（本ファイル）
├── index.html            # メインHTMLファイル
├── style.css             # デザインCSSファイル
├── main.js               # アプリロジックJavaScriptファイル
└── docs/                 # インターン課題提出用ドキュメント
    ├── SPEC.md           # 要求仕様書
    ├── API_NOTES.md      # API連携仕様書
    ├── TESTCASES.md      # テスト仕様書
    ├── STATUS.md         # 開発ステータス管理
    └── PROMPTS.md        # AIプロンプト集
```

## 🚀 使い方（ローカル実行）
1. このフォルダの中にある `index.html` をブラウザ（Chrome等）で直接開くだけで起動します。
2. アプリ画面上の「設定（歯車マーク）」をクリックし、ご自身の **Gemini APIキー** を入力して「保存」します。
3. 講義名（任意）を入力し、録音した音声ファイル（最初は30秒などの短いファイルを推奨）を選択します。
4. 「実行」ボタンを押すと、自動的に処理が始まります。

> **Gemini APIキーの取得方法**
> [Google AI Studio](https://aistudio.google.com/) にアクセスし、Googleアカウントでログイン後、「Get API key」から無料で取得できます。

## 🌐 GitHub Pagesへの公開手順
1. GitHubで新しいパブリックリポジトリ（例: `lecture-audio-note-ai`）を作成します。
2. このフォルダ内のすべてのファイル（`docs/` や `index.html`, `style.css` など）をリポジトリへアップロード（または `git push`）します。
3. リポジトリの **Settings** ＞ **Pages** に移動します。
4. **Build and deployment** ＞ **Branch** にて `main` (または `master`) ブランチの `/ (root)` を選択し、「Save」を押します。
5. 数分後、発行されたURLにスマートフォンなどからアクセスすることで、アプリをWeb公開状態で利用できます。
