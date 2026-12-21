---
title: Agent 管理
metaDescription: System settings › AI › Agents で Chat Agent と Coding Agent を追加・管理し、チーム標準 Agent、利用ロール、Web 検索、実行モード、操作権限スコープを設定する方法を解説します。
---

**System settings › AI › Agents**（`/settings/agents`）では、すべての **Chat Agent** と **Coding Agent** を一覧管理し、種別（All / Chat Agent / Coding Agent）や状態（Enabled / Disabled）で絞り込み、チーム全体の標準対話 Agent を指定できます。

![System settings › AI › Agents 一覧画面。Team default Agent セレクター、フィルター、有効な Chat Agent と Coding Agent を表示](/assets/manual/foundation/agents/agents-list.webp)

## Agent を追加する

モデルサービスを設定したりランタイムを接続したりしただけでは対話リストに表示されません。利用したいモデルごとに Agent を追加します。右上の **Add agent** を開き、種別を選んで対象モデルにチェックを入れると即座に有効化されます。

### Chat Agent の追加

**Chat Agent** を選ぶと、設定済み[モデルサービス](models.md)ごとに利用可能な対話モデルが表示されます。

- すでに有効なモデルはチェック済み・ロック表示となり編集リンクが付きます。以前無効化したモデルは再チェックすると既存設定を保ったまま再有効化できます。
- サービスに API キーがない・無効になっている場合も、モデルサービス管理権限があればドロワー内で直接キー入力・有効化・**Add by model ID**・**Add model service** を行えます。
- 新規 Chat Agent は既定で `サービス名 · モデル名`、モデル既定の推論強度、**All members** 公開、対応モデルでは Web 検索オン、操作権限は **Follow current user (business operations only)** で作成されます。

> [!TIP] より手軽な追加方法
> [モデルサービス](models.md)で新規サービス追加や対話モデル追加を行う際、下部の **Add agents for newly checked chat models** が既定でオンになっているため、保存と同時に Chat Agent が自動作成されます。

### Coding Agent の追加

**Coding Agent** を選ぶと、接続済み[ランタイム](runtimes.md)が報告しているモデルがコーディングツール別に一覧表示されます。

- ランタイム管理権限があれば、ドロワー内でそのまま **Add runtime** を展開して接続したり、サインイン後に **Check again** で再検出したりできます。
- 新規 Coding Agent は既定で `ツール名 · モデル名`、実行モード **Edit code** となり、利用可能な任意のランタイムで実行されます。

## チーム標準 Agent を設定する

一覧上部の **Team default Agent** は、個人設定をしていないメンバーが新規会話を始めるときの既定 Agent を決めます。

- **有効（Enabled）** かつ対話対象が **All members** の Agent のみ選択できます。未設定時は最初に利用可能な Chat Agent が自動選択されます。
- チーム標準に指定されている間は、その Agent の削除や **Who can chat** のロール限定への変更はサーバー側で拒否されます（先に標準指定を変更または解除してください）。

## 基本設定と機能を構成する

一覧の行またはメニューの **Edit** から詳細画面の **Basic settings** タブを開きます。

![Chat Agent 詳細の Basic settings タブ。名前、得意分野、モデルサービスと接続テスト、推論強度、対話対象、機能スイッチを表示](/assets/manual/foundation/agents/agents-detail.webp)

### 名前・得意分野・推論強度

- **Name**：対話ピッカーや履歴一覧に表示される名前です。Chat Agent の名前を空にして保存すると `サービス名 · モデル名` に戻ります。
- **Good at**：メンバーが使い分けを判断する説明文です。Coding Agent には設計レビューや定型実装などのテンプレート挿入と元に戻す機能があります。
- **Source**：作成後にモデルを変更することはできません（別モデルを使う場合は新しく Agent を追加します）。Chat Agent では API キー状態と **Test connection** ボタン、Coding Agent ではオンラインの共有・個人ランタイム数が表示されます（個人ランタイムのみの場合は所有者本人の依頼のみ受付と表示されます）。
- **Reasoning effort**：モデル／ツール既定のままにするか、具体的な思考レベルを指定します（メンバーが個人設定や個別会話で上書きできます）。

### 対話対象と機能スイッチ

- **Who can chat**：**All members** または **Specific roles**（1 つ以上のロール必須）を選びます。対象外ロールのメンバーには表示されず API 呼び出しも拒否されます。**Agent 管理権限を持っていてもこの制限は回避できません**（無制限の `root` ロールのみ全 Agent と対話可能です）。
- **Web search（Chat Agent のみ）**：公式プロバイダーの対応モデルでネイティブ Web 検索をオン／オフします。非対応モデルでは自動的に無効表示になります。
- **Sandbox（Chat Agent のみ）**：読み取り専用表示。スクリプト実行やファイル処理が隔離されたサーバーサンドボックス上で動くことを示します。

### コーディングツール実行モード

**Coding Agent** 専用の項目で、ランタイム上のコーディングツールにどこまでの操作を許すかを制御します（ランタイム本機のローカルポリシーにも引き続き従います）。

- **Read and plan**：読み取り調査と計画提案のみ行い、ファイルを編集しません。
- **Edit code（既定）**：コード編集や通常のワークスペース操作を許可します。
- **Unrestricted**：ツール側の確認プロンプトを省略し、隔離環境での自動実行を許可します。

## Agent の操作権限を制御する

**Action permissions** タブで、この Agent が業務上どこまでの操作を実行できるかを定めます。

![Agent 詳細の Action permissions タブ。Follow current user（業務操作のみ）と Custom scope の切り替え画面](/assets/manual/foundation/agents/agents-actions.webp)

### 現在のユーザーに従う設定とカスタム範囲

- **Follow current user (business operations only)（既定）**：呼び出したメンバー自身の業務操作権限に動的に追従し、**System settings** と `humanOnly` 操作は常に除外します。新しく追加した業務モジュールもそのまま動作します。
- **Custom scope**：許可する業務操作・ポータル操作・System settings 操作を個別に選択します。**Read-only business operations** や **Read-only troubleshooting (System settings)** のテンプレートも利用でき、高リスクまたはシステム設定操作を追加すると保存バーに赤い警告ドットが表示されます。

### 越えられないセキュリティ境界

1. **常に積集合で判定**：Agent が実行できるのは「Agent 側の許可範囲」と「呼び出し元ユーザー自身の権限」の両方を満たす操作だけです。権限昇格は起きません。
2. **行レベル範囲は常にユーザーに従う**：ここで決めるのは操作単位の上限であり、どのレコードを閲覧・更新できるかは常に[ロールと権限](../roles-and-permissions.md)のデータルールで判定されます。

## 無効化・削除と利用不可時の確認ポイント

- **無効化と再有効化**：無効化すると新規会話の選択肢から外れ、待機中の実行も取り消されます。右上の **Disabled** タブからいつでも再有効化できます。
- **削除ルール**：削除できるのは **Chat Agent** のみです（過去の会話は読み取り専用で残り、同一モデルを再追加すると元の ID で復元されます）。**Coding Agent** やシステム管理 Agent は削除できないため無効化で対応します。
- **利用不可と表示された場合**：
  - Chat Agent は[モデルサービス](models.md)が無効・削除・キー未設定・モデルチェック解除になっていないか確認します。
  - Coding Agent が **No runtime** や **Quota reached** になっている場合は、[ランタイム](runtimes.md)でオンライン状態・ツールのサインイン状態・クォータ制限を確認します。

## 関連ドキュメント

- Chat Agent が利用する LLM 接続の管理：[モデルサービス](models.md)
- Coding Agent の実行マシン接続と監視：[ランタイム](runtimes.md)
- 対話パネルや `/chat` での利用方法：[マイ会話とサイドパネル](chat.md)
- 業務画面との協働設計：[オンライン Agent](../../agent/online-agent.md)
