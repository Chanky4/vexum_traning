# Gemini API 連携仕様書 (API_NOTES.md)

このドキュメントは、Gemini APIを用いて音声文字起こしと要約を実装するための公式ドキュメント情報をまとめたものです。

## 1. 参照公式ドキュメント・URL
- **Gemini API 最新モデル一覧**: [Gemini API Models List](https://ai.google.dev/gemini-api/docs/models?hl=ja)
- **音声ファイルのプロンプト処理**: [Prompting with Audio](https://ai.google.dev/gemini-api/docs/audio)
- **APIキーの作成と管理 (AI Studio)**: [Google AI Studio](https://aistudio.google.com/)

---

## 2. 使用モデルとエンドポイント
最新のGeminiモデル規格に準拠します。

- **使用モデル名 (推奨)**: `gemini-3.5-flash` (または安定版の `gemini-1.5-flash`)
- **APIエンドポイント**:
  ```http
  POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=YOUR_API_KEY
  ```
  ※ `YOUR_API_KEY` の部分は、ユーザーが画面から入力して `localStorage` に保存した値を使用します。

---

## 3. リクエスト＆レスポンス仕様

### 3-1. 【フェーズ1】音声からの全文文字起こし (Transcription)
短い音声（最大約20MB以下）を `inlineData` (Base64エンコードデータ) として直接APIに送信します。

#### HTTP リクエスト
- **Method**: `POST`
- **Headers**:
  - `Content-Type: application/json`
- **JSON Payload (Body)**:
  ```json
  {
    "contents": [
      {
        "parts": [
          {
            "text": "添付された音声ファイルの発話をすべて、日本語で一言一句正確に文字起こししてください。前置きや解説、余計な挨拶は一切省き、文字起こしテキストのみを出力してください。"
          },
          {
            "inlineData": {
              "mimeType": "audio/mp3",
              "data": "BASE64_ENCODED_AUDIO_STRING"
            }
          }
        ]
      }
    ]
  }
  ```

#### JSON レスポンス (成功例)
```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "本日の講義は、プログラミングとAIの連携について解説します。まずAPIとは外部サービスを呼び出す窓口のことであり..."
          }
        ],
        "role": "model"
      },
      "finishReason": "STOP"
    }
  ]
}
```

---

### 3-2. 【フェーズ2】文字起こしテキストからの要約と要点生成 (Summary)
前段で生成した文字起こしテキストをプロンプトに埋め込み、要約と要点を生成します。

#### HTTP リクエスト
- **JSON Payload (Body)**:
  ```json
  {
    "contents": [
      {
        "parts": [
          {
            "text": "以下の文字起こしテキストを読み込み、指示に従って要約と要点を作成してください。\n\n【指示】\n1. 全体の要約を3行（3文）以内で記述してください。\n2. 特に重要なポイントを3〜5個の箇条書きでまとめてください。\n\n【文字起こしテキスト】\n本日の講義は、プログラミングとAIの連携について解説します。まずAPIとは外部サービスを呼び出す窓口のことであり..."
          }
        ]
      }
    ]
  }
  ```

---

## 4. 制限事項と注意点

### 4-1. 音声フォーマットとサイズ制限
- **対応フォーマット**: Gemini APIは `audio/mp3`, `audio/wav`, `audio/m4a`, `audio/ogg`, `audio/webm` 等をサポートしています。
- **サイズ制限 (inlineData)**: `inlineData` を使う場合、最大リクエストサイズは約 **20MB** です。
- **実用上の推奨**: 研修課題のデバッグを円滑に進めるため、ファイルサイズは **30秒〜2分程度（数MB以下）** の極めて短い録音ファイルを使用してください。

### 4-2. セキュリティ制約
- APIキーは絶対にフロントエンドのコードに直書きしないでください。
- `localStorage` に保存されたAPIキーはクライアントサイドでのみ処理され、外部のサーバーには一切送信されません（Gemini APIへの直通通信を除く）。
