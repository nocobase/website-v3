---
title: ロールと権限
metaDescription: NocoBase 3 の統一認可基盤を解説：System settings でのページ権限・業務操作・行レベルデータ範囲、4 層データルールの合成式、humanOnly 保護、権限チェックによる診断方法を紹介します。
---

**ロールと権限**基盤は `@nocobase/app-plugin-authorization` と関連データルールプラグイン（デフォルトアクセス・共有ルール・制限ルール）により提供され、「サインイン済みのメンバー・オンラインエージェント・API キーがどの画面を開け、どの操作を実行でき、どのデータ行へアクセスできるか」を一元決定します。

Web UI でのクリック、[オンラインエージェント](../agent/online-agent.md)のツール呼び出し、[アプリ CLI](../agent/app-cli.md) コマンド、[API キー](api-keys.md)経由の API リクエストのすべてが**同一の認可エンジン**を通ります。

- **管理画面**：**System settings › Accounts & permissions › Roles & permissions**（`/settings/roles`）
- **上部 3 タブ**：**Roles** · **Data rules** · **Permission check**

## ロール管理：ページ・業務操作・システム設定・メンバー

**Roles** タブの左側でロールを管理し、右側 4 つのサブタブで細かな権限を設定します。

![System settings › Roles & permissions › Roles タブで標準ロール・業務ロール一覧と Page access・Business operations・System settings・Members の 4 タブを確認する](/assets/manual/foundation/roles-list.png)

標準アプリには 2 つの組み込みロールがあり、業務モジュールに合わせて業務ロール（例：サポートチケットの `Support agent` / `Support lead`）を追加します。

- **System administrator（`root`）**：現在・将来の全画面・全操作・全設定を包含する `All permissions`（読み取り専用）。日常業務には専用ロールを使い、`root` の乱用を避けます。
- **Member（`member`）**：保護された基本ロール（`Protected`）。全員共通の最小限ベースライン用であり、機微な業務操作は付与しません。
- **業務ロール（`Support agent` / `Support lead` など）**：左側の `+` から作成、またはローカルエージェントによるモジュール構築時に初期化し、右パネルで柔軟に調整します。

各ロールの編集パネルは次の 4 タブ構成です。

| サブタブ | 制御対象 | 設定のポイント |
| --- | --- | --- |
| **Page access** | メインメニューや設定画面で開けるページ | 未選択ページはメニュー非表示かつ URL 直接アクセスも遮断。操作権限とは独立しており、**Adjust operations** から関連 API をすぐ確認可能 |
| **Business operations** | 閲覧・作成・更新・クローズなどの業務操作と**行レベルデータ範囲** | 同一操作でもロール別に範囲を変更可能（例：`Support agent` は `Own assigned tickets`、`Support lead` は `All Records`）。高リスク操作には `Sensitive` 表示 |
| **System settings** | ユーザー・ロール・通知・スケジュール・ファイル・AI など管理機能の閲覧／変更権 | `root` を渡さずに担当別の部分管理者を委任可能 |
| **Members** | そのロールを持つメンバーの一覧と管理 | [ユーザー](users.md)画面のロール割り当てと同一データソースを共有 |

> [!TIP] 高リスク操作を守る humanOnly ガードレール
> サーバー側で `humanOnly` と宣言された機微操作（例：チケットの `Close ticket`）は人のブラウザセッション専用となり、[オンラインエージェント](../agent/online-agent.md)へ付与できず、[アプリ CLI](../agent/app-cli.md) のコマンド一覧にも出現しません。

## データルール：4 層の行レベル範囲の合成式

ロール範囲だけでは表現しきれない横断共有や例外除外は **Data rules** タブで設定します。画面上部には最終データ範囲の合成式が明示されます。

> **有効なデータ範囲 = `+ 全員共通のデフォルトアクセス` + `ロール範囲` + `共有ルール` − `制限ルールで除外されたレコード`**

![System settings › Roles & permissions › Data rules タブで 4 層データ範囲の合成式と Default access・Sharing rules・Restriction rules サブタブを確認する](/assets/manual/foundation/roles-data-rules.png)

いずれのルールも操作権限そのものは付与せず、対象操作の権限を持つ主体に対して行範囲を調整します。

1. **Default access（デフォルトアクセス）**：対象操作権限を持つ全員へ共通の閲覧／操作範囲を追加します（例：公開アナウンス）。
2. **Sharing rules（共有ルール）**：特定の相手やグループへ追加レコードを共有します（例：重要顧客チケットをエスカレーション担当へ共有）。
3. **Restriction rules（制限ルール）**：上記の和集合から該当レコードを最優先で**除外**します（例：機密・凍結・特定地域データの隔離）。

## 権限チェックと構成ヘルス診断

「なぜこの担当者にこのチケットが見えないのか」「この API キーで何ができるのか」を調べる際は、**Permission check** タブ（システム管理者専用）で即座に診断できます。

![System settings › Roles & permissions › Permission check で Maya Lin を選択し、有効ロール、許可されたページ数・業務操作数、および Consistent 診断結果を確認する](/assets/manual/foundation/roles-permission-check.png)

- **Check access**：**A member**・**System key**・**Personal key** を選択し、サーバーが実際に算出する有効権限を一括表示します（例：`Maya Lin` はページ `1` 件、業務操作 `4` 件、システム設定 `0` 件、画面と操作の整合性は `Consistent`）。**Check one page or operation** で個別操作の許可／拒否理由を追い、**Low-level debug view** で詳細なポリシー判定も確認できます。
- **Configuration health**：「ページを開けるのにデータ取得操作がない」「操作はあるのに開ける画面がない」といった設定不整合を自動検出します。

## エージェント協働時の活用

- **自然言語で権限ルールを明記する**：誰がどのページを開け、どの操作を実行し、どの行まで見え、どれを `humanOnly` にするかを伝えれば、ローカルエージェントが `nocobase-app-plugin-authorization` Skill に沿って宣言・サーバー強制・`pnpm nocobase authorization check` まで完了します。
- **2 段階で検収する**：まず **Roles & permissions** に業務画面と操作が並んでいることを確認し、次に **Permission check** および一般ロール（例：`Maya Lin`）での実ログインにより、UI 非表示と直接 API 遮断の両方を検証します。

## 関連ドキュメント

- メンバーアカウント管理とロール割り当て：[ユーザー](users.md)
- 個人キー・システムキーと権限の交差ルール：[API キー](api-keys.md)
- サポートチケットでのロールと行レベル範囲の実機検収：[ローカルエージェントでアプリを構築する](../agent/local-agent.md)
- 開発者向けリソース宣言・サーバーポリシー API：[開発 › 権限管理](../../core/using-plugins/authorization/permissions.md)
