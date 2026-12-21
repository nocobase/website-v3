---
title: モデルサービス
metaDescription: System settings › AI › Model services で LLM プロバイダー、対話・Embedding・Rerank モデル、ベクトル次元、接続テスト、Chat Agent の自動作成を設定する方法を解説します。
---

**System settings › AI › Model services**（`/settings/models`）では、LLM API 接続を一元管理します。ここで設定したサービスは対話パネルの **Chat Agent** と、アプリ共通のモデルゲートウェイ（[ナレッジベース](../knowledge.md)の **Embedding**・**Rerank** やバックグラウンドのテキスト生成など）の両方に使われます。Coding Agent は独自のランタイムを使うため、ここのモデルサービスは使用しません。

![System settings › AI › Model services 一覧画面。OpenAI、Anthropic、DeepSeek、Local Ollama のモデル種別と稼働状態を表示](/assets/manual/foundation/agents/models-list.webp)

名前・ホスト・プロバイダーで検索でき、プロバイダー種別や状態（On / Off / No API key / No model on）で絞り込めます。

## 対応プロバイダーとモデル種別

標準で 9 種類のプロバイダーを搭載しており、プラグインで追加することも可能です。同じプロバイダー種別でも用途や請求アカウント別に複数登録できます。

| プロバイダー種別 | 既定の Base URL | API キー | 対応モデル種別 |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | 必須 | Chat、Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | 必須 | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | 必須 | Chat、Embedding |
| **DeepSeek** | `https://api.deepseek.com` | 必須 | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | 必須 | Chat、Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | 必須 | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | 任意（クラウド時は必須） | Chat、Embedding |
| **Cohere** | `https://api.cohere.com/v2` | 必須 | Chat、Embedding、Rerank |
| **OpenAI-compatible** | `http(s)://` の手動指定必須 | 任意 | Chat、Embedding、Rerank |

3 つのモデル種別はそれぞれ役割が異なります。

- **Chat（対話）**：Chat Agent の会話応答とバックグラウンドのテキスト生成に使用します。
- **Embedding（ベクトル）**：テキストをベクトル化し、[ナレッジベース](../knowledge.md)の意味検索インデックスに使います。
- **Rerank（再ランキング）**：検索候補の関連度を再評価し、検索精度を高めます。

> [!TIP] OpenCode ゲートウェイの自動ヘッダー
> Base URL が `opencode.ai` またはそのサブドメインの場合、必要な `x-opencode-session` ヘッダーが自動的に付与されます。

## サービス追加と Chat Agent の自動作成

右上の **Add service** または既存サービスの行をクリックして編集ダイアログを開きます。

![OpenAI モデルサービス編集ダイアログ。接続情報、取得モデル一覧、ベクトル次元、モデル別テストボタン、Chat Agent 自動作成チェックボックスを表示](/assets/manual/foundation/agents/models-editor.webp)

1. **プロバイダー種別と名前を指定**：プロバイダー種別は作成後に変更できません。公式エンドポイントを使う場合は **Base URL** を空欄のままにし、プロキシ経由のときだけカスタム URL を入力します。
2. **API キー入力とモデル取得**：キーを入力して **Fetch models** を押すと利用可能なモデル一覧を取得します。一覧 API がない場合は下部の **Model ID** から手動追加できます。
3. **モデル選択と Chat Agent 自動作成**：サービスが有効で新しい対話モデルにチェックを入れ、かつ Agent 管理権限がある場合は、下部の **Add agents for newly checked chat models** が既定でチェックされます。保存すると対応する Chat Agent が自動生成され、追加済み・既存・失敗の内訳（失敗時はワンクリック再試行可）が表示されます。

## モデル有効化・ベクトル次元・接続テスト

- **モデル種別の確認**：複数種別対応プロバイダーではモデル ID から `Chat` / `Embedding` / `Rerank` が自動推定されます。誤判定があれば各行のドロップダウンで修正します。
- **Vector size（Embedding のみ）**：`1–8192` の範囲で指定できます（空欄でモデル既定値）。すでにナレッジベースでインデックス構築済みのモデルは、後から次元を変更しないでください。
- **接続テストとモデル別テスト**：
  - **Test connection** は保存前のフォーム下書きと先頭の選択モデルを使って疎通確認を行います。
  - 各行右端の **フラスコアイコン** は選択した種別として応答するかを個別に検証し、別種別のモデルと判定された場合は警告します。

## API キー保護と無効化・削除時の影響

- **書き込み専用の暗号化保管**：API キーは `secrets.keys` で暗号化保存され、ブラウザへ平文返却されることはありません。編集時に空欄のまま保存すると既存のキーを維持します。`secrets.keys` 未設定時は保存に失敗するため、[アプリ設定](../../operations/configuration.md)を確認してください。
- **権限境界**：閲覧には **Model services** の閲覧権限、追加・編集・モデル取得・接続テスト・削除には **管理** 権限（人間セッション限定、API キー不可）が必要です。
- **無効化やチェック解除**：既存の Chat Agent は削除されませんが一時的に利用不可となり、再有効化すると元に戻ります。
- **サービス削除**：そのサービスを使う Chat Agent は応答できなくなりますが、会話履歴・利用量履歴・[モデル価格](usage.md)はレポート用に保持されます。

## 関連ドキュメント

- 有効化した対話モデルの公開範囲とチーム標準設定：[Agent 管理](agents.md)
- 100 万トークン単価の設定とコスト確認：[利用量と価格](usage.md)
- Embedding / Rerank モデルを使った検索構築：[ナレッジベース](../knowledge.md)
- `secrets.keys` の設定とローテーション：[アプリ設定](../../operations/configuration.md)
