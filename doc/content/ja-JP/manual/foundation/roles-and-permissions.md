---
title: ロールと権限
metaDescription: 画面アクセス、業務操作、行レベルデータ範囲、フィールドレベルの読み書き権限、デフォルト・共有・制限ルール、保存前差分確認、権限チェックを人・API キー・業務 Agent で共有する NocoBase の統一認可モデルを解説します。
---

**ロールと権限**は、メニューや画面表示、業務操作、**行レベルのデータ範囲**、**フィールドレベルの読み書き権限**、高リスクな人間確認操作までを一貫して制御する統一認可モデルです。ブラウザー、[業務 Agent](business-agents.md)、[アプリ CLI](cli-and-mcp.md)、[API キー](api-keys.md)のいずれからのリクエストも同じサーバー側チェックを通過し、行・フィールド条件はデータベースクエリ層で厳格に適用されます。

- **管理画面**：**System settings › Roles & permissions**（`/main/settings/roles`）

## 共通の権限モデル

| 実行主体 | 権限の決まり方 | 画面アクセス | 行レベルデータ範囲 | 人間限定（`humanOnly`）操作 |
| --- | --- | --- | --- | --- |
| **ロール（人）** | 割り当てられた 1 つ以上のロール（複数時は**和集合**） | **可** | ロール範囲とデータルールを合成 | **可**（ブラウザーセッション） |
| **API キー** | 個人キー = 本人権限 ∩ 選択範囲、システムキー = 専用権限セット | 不可 | 個人キーは本人準拠でさらに絞り込み可。システムキーは本人基準ルールなし（制限ルールは適用） | **不可** |
| **業務 Agent** | 既定は起動ユーザーの業務操作に追従（システム設定除外）、任意で上限設定して積集合 | 不可 | 常に起動メンバーを継承 | **不可** |

ロール編集、API キー管理、ユーザー削除、重要伝票の取消といった高リスク操作を **`humanOnly`** にしておくと、ログイン中の人間がブラウザーから実行する操作だけを許可し、API キーや業務 Agent からは実行できません。

## ロールと 4 つの権限軸

![System settings › Roles & permissions：1 上部 3 タブ、2 ロール一覧、3 4 つの権限軸、4 業務操作と行レベルデータ範囲](https://static-docs.nocobase.com/v3/manual/foundation/roles-editor-v2.webp)

図中の番号に沿って構成を確認できます。

1. **Roles / Data rules / Permission check**：基本ロール設定、横断共有・上限ルール、実効権限の診断を切り替えます。
2. **ロール一覧**：既定の **System administrator（`root`）**（全権限、最低 1 名必須）と **Member（`member`）**（基礎権限のみ。機密業務は営業担当・経理などの個別ロールへ分離）。
3. **4 つの権限軸**：
   - **Page access**：メニュー表示と直接 URL 制御（ロール専用）。未許可ページは自動非表示となり直リンクも遮断します。
   - **Business operations**：API とデータベースを守る本丸の層。
   - **System settings**：通知専任・スケジュール専任など管理画面単位で権限委譲できます。
   - **Members**：[ユーザー](users.md)と共通の割り当てデータを即時反映。他 3 タブの権限変更は保存前に **Review & save** で追加・削除・範囲変更を一覧表示し、高リスク権限を警告したうえで適用します。
4. **操作権限・行レベル範囲・フィールド権限**：
   - **行レベルデータ範囲**：各操作に **All records / Records I own / Records I created / My departments / My departments and subdepartments / Custom filter / Specific records** を設定でき、編集などを **Same as view** で連動できます。図の `sales_rep` では受注・顧客の閲覧を **Records I own**、編集を **Same as view** にし、**Sensitive** 付きの **Approve** はオフにしています。
   - **フィールドレベルの読み書き権限**：操作ごと（閲覧・新規・編集・出力等）に**閲覧可能フィールドと更新可能フィールド**を個別制御できます（例：営業担当には受注の原価・粗利を非表示にし、編集時は備考のみ許可して単価をロック）。サーバー側で直接フィルタ・遮断されるため、画面・API・出力・Agent の結果が常に一致します。

## データルール

ロール範囲だけでは表しにくい全社共通閲覧、条件指定・個別指定による部署横断共有、厳格な上限設定は **Data rules** タブで行います。

> **実効データ範囲 =（Default access + ロール範囲 + Sharing rules）∩ Restriction rules**

前提：**データルール単体で操作権は付与されません**。対象操作（例：`Orders › View`）を保持している必要があります。

![System settings › Roles & permissions の Data rules タブ：Default access・Sharing rules・Restriction rules を管理](https://static-docs.nocobase.com/v3/manual/foundation/roles-data-rules-v2.webp)

- **Default access（基礎行の補完）**：例として「受注閲覧権を持つ全員が自分の担当受注を見られる」「公開お知らせを全員が読める」を 1 回で設定します。和集合のため「All records」にすると個別ロールで狭められません。
- **Sharing rules（条件指定・個別レコードの横断共有）**：**フィルター条件**（例：東日本エリアの大型受注をエンタープライズ責任者へ常時共有）または**特定レコード指定**（例：月末納品の重要受注 3 件をアフターサービス責任者へ一時共有）で対象ユーザー・ロールへ公開し、不要になれば削除して即回収できます（全件共有は不可）。
- **Restriction rules（最優先の上限）**：例として営業ロールに属するインターンにアーカイブ済み・機密契約を見せない場合、**許可を残す範囲**（`status ≠ archived` 等）を記述します。範囲外はすべてのロールや共有ルールに優先してサーバー側で強制拒否されます。

## 権限チェック

システム管理者向けの **Permission check** タブで、実効権限を即座に診断できます。

![System settings › Roles & permissions の Permission check タブ：メンバーや API キーの実効権限と画面・操作整合性を診断](https://static-docs.nocobase.com/v3/manual/foundation/roles-permission-check-v2.webp)

- **Check access**：任意のメンバー、システムキー、個人キーを選び、画面と業務操作の整合性を確認。**Why?** からどのロール・データルール・`humanOnly` が効いているか追跡できます。
- **Configuration health**：失効した過去権限、未登録リソース、タイトル欠落ルートを一括検出します。

## 自然言語で Coding Agent に業務権限を定義させる

未宣言の業務ページは既定で管理者限定となり、行レベル条件は DB クエリ層へ組み込まれ、`pnpm nocobase authorization check` で漏れを静的検証できます。

```prompt
契約管理モジュールを作成してください：
法務担当は自分が担当する契約のみ閲覧・編集でき、法務マネージャーは自部署と配下部署の全契約を閲覧できます。
「契約取消」は高リスクかつ人間限定操作とし、法務マネージャーがブラウザーで確認した場合のみ許可（API キーと業務 Agent は不可）。契約権限は組み込みの Member ロールへ付けないでください。
```

## 関連ドキュメント

- アカウントとロール割り当て：[ユーザー](users.md)
- 部門ベースのデータ範囲：[組織構造](organization.md)
- 個人キー・システムキーの発行：[API キー](api-keys.md)
- メニュー非表示と権限剥奪の違い：[ページとメニュー](pages-and-menus.md)
- 開発者向けリファレンス：[開発 › 権限管理](../../core/using-plugins/authorization/permissions.md)
