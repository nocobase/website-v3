---
title: "データモデル"
description: NocoITAM のテーブル、主なフィールドと値、レコード同士の関連、フィールドやテーブルを追加する方法を説明します。
---

このページでは、NocoITAM のテーブルと主なフィールド、データモデルを変更する方法を説明します。テーブルは `database/main/migrations/` のマイグレーションで定義されています。`server/providers/itam/collections.ts` には、認可から見た各テーブルのフィールドと操作が並んでいます。

全体の約束事：

- **主キー**：`id` は文字列です。運用中に作成されるレコードは UUID を使い、シードデータのレコードは `cat-laptop`、`loc-hq` のような読みやすい id を使います。
- **関連**：レコード同士は `modelId`、`locationId` のような id フィールドで関連付けます。データベースには外部キー制約がなく、関連の整合性はサービスが保証します。
- **共通フィールド**：ほとんどのテーブルに `createdById`、`createdAt`、`updatedAt` があります。デバイス、在庫、利用権、各種の書類には担当者の `ownerId` もあります。
- **ステータス**：デバイス、発注書、修理、棚卸タスク、廃棄のステータスは、ライフサイクルの遷移でしか変わりません。遷移は `server/lifecycles/` で定義され、遷移ごとに記録が残ります。
- **拡張フィールド**：カテゴリの `fieldTemplate` はその種類の資産の拡張フィールドを定義し、値はデバイス、在庫、利用権の `attributes` に保存されます。モデルの `attributes` は新しいデバイスの既定値です。
- **コストのフィールド**：価格や帳簿価額などのフィールドは、閲覧を許可されたロールにだけ返されます。下の表ではコストのフィールドとして示しています。
- **データベース**：既定では SQLite（`storage/itam.sqlite`）を使い、PostgreSQL と MySQL にも対応しています。

## テーブル

**マスタデータ**

| テーブル | 内容 | 主なフィールド |
| --- | --- | --- |
| `categories` | カテゴリ（ツリー構造） | `parentId`。`appliesTo` 資産の種類：`device` デバイス、`accessory` アクセサリ、`consumable` 消耗品、`component` 部品、`entitlement` 利用権。`requiresSerial`、`assignableToPerson`。減価償却、保証、更新、棚卸の周期。`fieldTemplate` 拡張フィールド |
| `models` | モデル | `categoryId`、`manufacturerId`、`code` コード、`specification`、画像、`warrantyMonths`、`releaseDate`、`eolDate`、`eosDate`、`attributes` |
| `softwareProducts` | ソフトウェア製品 | `manufacturerId`、`categoryId`、`deliveryMethod`、`website` |
| `manufacturers` | メーカー | `website`、`supportUrl`、`supportPhone`、`supportEmail` |
| `vendors` | 仕入先 | `types`、連絡先の担当者、電話番号、メールアドレス、住所、Web サイト |
| `locations` | 場所（ツリー構造） | `parentId`、`type`、`address` |
| `departments` | 部署（ツリー構造） | `parentId`、`managerId`、`positions` 役職の一覧 |
| `onboardingKits` | 入社キット | `departmentId`、`position`、`items`（モデル、カテゴリ、またはソフトウェア製品とその数量） |
| `people` | 従業員 | `employeeNo`、`email`、`departmentId`、`position`、`locationId` 勤務場所、`userId` 紐付けたユーザーアカウント、`employmentStatus`：`pending` 入社予定、`active` 在籍、`left` 退職済み。`hireDate`、`leaveDate`、`onboardingOwnerId` 入社手続きの担当者 |

**資産**

| テーブル | 内容 | 主なフィールド |
| --- | --- | --- |
| `devices` | デバイス。1 台につき 1 レコード | `deviceNo`、`serialNo`、`modelId`（とモデルから引き継ぐ `categoryId`、`manufacturerId`）。`status`：`inStock` 在庫、`inUse` 使用中、`onLoan` 貸出中、`inRepair` 修理中、`retired` 運用停止、`pendingDisposal` 廃棄待ち、`disposed` 廃棄済み、`lost` 紛失。`ownership`：`owned` 自社所有、`leased` リース、`borrowed` 借用、`byod` 従業員所有。`assigneeType`、`assigneeId` 従業員、場所、デバイスへの割り当て。予約と貸出の期限。`locationId`、`departmentId`、`vendorId`、`purchaseOrderId`。`warrantyEndDate`、`plannedReplacementDate`、`lastAuditedAt`。コストのフィールド `purchasePrice`、`bookValue`、`depreciatedAmount` |
| `stockItems` | アクセサリ、消耗品、部品。1 ロットにつき 1 レコード | `kind`：`accessory`、`consumable`、`component`。`categoryId`、`modelId`、`locationId`。`totalQuantity`、`usedQuantity`、`minimumQuantity` 最低在庫数 |
| `stockHoldings`、`stockMovements` | 在庫を誰が持っているかと、入庫、払い出し、回収、調整の各記録 | `holderType`、`holderId`、`quantity`。記録の `type` と発生元 |
| `entitlements` | 利用権。永続ライセンスとサブスクリプションは同じテーブル | `kind`：`perpetual` 永続、`subscription` サブスクリプション。`softwareProductId`。`licensingModel`：`perUser` ユーザー単位、`perDevice` デバイス単位、`site` サイトライセンス、`free` 無償。`seatCount`、`assignedCount`、`complianceStatus`：`compliant` 準拠、`overAllocated` 超過割り当て、`idle` 未使用。`productKey`（閲覧には別途の付与が必要）。`startDate`、`expiryDate`、`maintenanceExpiryDate`。サブスクリプションの `billingModel`、`billingCycle`、`autoRenew`。コストのフィールド `unitPrice`、`annualCost` |
| `entitlementSeats` | シートの割り当て | `entitlementId`、`holderType`（従業員またはデバイス）、`holderId`、`account`、割り当てと解放の日時 |

**業務の書類**

| テーブル | 内容 | 主なフィールド |
| --- | --- | --- |
| `purchaseOrders` | 発注書 | `orderNo`、`reason`、`ownerId` 担当者、`departmentId`、`vendorId`、`neededBy`、`expectedAt`。`status`：`draft` 下書き、`pendingApproval` 承認待ち、`approved` 承認済み、`rejected` 却下、`ordered` 発注済み、`partiallyReceived` 一部入荷、`completed` 完了、`cancelled` キャンセル。コストのフィールド `estimatedTotal` |
| `purchaseOrderLines`、`purchaseReceipts` | 発注明細と入荷ごとの記録 | 明細の `itemType`、`modelId` または `softwareProductId`、`quantity`、`receivedQuantity`、コストのフィールド `unitPrice`。入荷で作成されたデバイス、在庫、利用権 |
| `approvals` | 発注書と廃棄の承認。Approvals プラグインが実行し、結果はこのテーブルにも書き込まれます | `subjectType`、`subjectId`、`amount`、`approverIds`、`status`：`pending`、`approved`、`rejected`、`withdrawn`。`comment` |
| `repairs` | 修理 | `repairNo`、`deviceId`、`method`、`vendorId`、`faultCategory`、`faultDescription`、`result`：`inProgress`、`repaired`、`unrepairable`、`replaced`、`cancelled`、`scrapped`。見積と、修理か交換かの提案。コストのフィールド `cost`、`quoteAmount` |
| `auditTasks`、`auditItems` | 棚卸タスクと、デバイスごとの棚卸結果 | タスクの `scope`、`executorIds`、`status`。明細の帳簿上と実際の場所、使用者、ステータス、`result` と `resolution` |
| `disposals`、`disposalDevices` | 廃棄と、そこに含まれるデバイス | `disposalNo`、`method`、`reason`、`status`：`draft`、`pendingApproval`、`approved`、`rejected`、`executed`。引き取り先、データ消去の方法。コストのフィールド `bookValueTotal`、`proceeds`、`expenses` |

**レコードの履歴と添付ファイル**

| テーブル | 内容 |
| --- | --- |
| `historyEvents` | 履歴：各操作、コメント、発生元（インポート、スケジュールタスク、デバイス同期、AI の提案、資産管理エージェントの提案） |
| `changeLogs` | フィールド単位の変更：変更前と変更後の値 |
| `allocations` | 割り当て、貸出、移管、返却の各期間 |
| `attachmentLinks`、`itamFiles` | 添付ファイルとレコードの関連、ファイルの情報。ファイルの中身はファイルプラグインがストレージに保存します |
| `reminders` | ワークベンチの「要注意」の通知。毎日のメンテナンスで再計算されます |

**その他のテーブル**

| テーブル | 内容 |
| --- | --- |
| `itamSettings` | キーと値の形式の設定：業務設定の各項目、業務ガイド、Agent のスイッチ |
| `numberSequences` | 各種の番号の現在の連番 |
| `managedDevices`、`deviceSyncRuns` | MDM プラットフォームが報告したデバイスのレコード（台帳のデバイスに紐付け）と、同期ごとの記録 |
| `deviceSyncConnections`、`deviceSyncDismissals`、`deviceSyncExemptions` | ページで保存した MDM の接続（シークレットは暗号化）、無視した差異、管理対象外にしたデバイス |
| `itamAgentRuns` | バックグラウンドの Agent の各実行とその提案 |
| `itamPlans`、`itamPlanSteps` | 資産管理エージェントと MDM 差異のフォローアップが提案し、人の確認を待つ計画とそのステップ |
| `receiptRuns`、`onboardingRuns` | 納品書から入荷の各読み取りと、入社者のデバイス選びの各実行 |
| `demoRecords` | デモデータが作成したレコード。消去するときはこれをもとに削除します |

ユーザー、ロール、会話、スキル、モデルサービス、承認フロー、通知、テーブル設定、スケジュールタスク、ライフサイクルの遷移のデータは NocoBase のプラグインが保存・管理しており、上の表には含まれません。

## データモデルを変更する

**まず拡張フィールドで足りるかを確認する**：ある種類の資産に記録する項目を増やしたいだけなら、たとえばノート PC のメモリやディスクであれば、**マスタデータ › カテゴリ** でそのカテゴリの **拡張フィールド** を編集するだけで済み、コードの変更は不要です。フィールドの型には、テキスト、数値、日付、選択、はい / いいえがあり、必須にすることもできます。値が入力済みのフィールドは非表示にはできますが、削除はできません。

コードを変更する必要がある場合、データモデルの変更はすべてデータベースのマイグレーションから始まります。

- **マイグレーションは変更しない**：マージ済みのマイグレーションは履歴であり、修正は新しいマイグレーションで行います。マイグレーションは自己完結させ、各フィールド、インデックス、対応する `down` を明記します。エクスポートする `name` はファイル名と一致させる必要があります。
- **マイグレーションの実行**：`pnpm nocobase db apply` を実行するか、`pnpm dev` を再起動します。まだマージしていないマイグレーションは、`pnpm nocobase db redo` でやり直せます。
- **生成されたファイルは変更しない**：`database/main/collections/` はマイグレーションから生成されます。
- **テスト**：マイグレーションは、実際のデータベースで `up` と `down` をテストします。

マイグレーションの書き方は [テーブルを作成してデータを初期化する](../../core/developing-apps/data-models-and-migrations.md) を参照してください。

**フィールドを追加する**：デバイスにフィールドを 1 つ追加する場合を例にします。

1. **マイグレーションを書く**：`database/main/migrations/` に新しいファイルを作ります。ファイル名は既存の形式に合わせ、`builder.alterCollection('devices', ...)` でフィールドを追加し、`down` で削除します。
2. **認可**：`server/providers/itam/collections.ts` のこのテーブルの `fields` にフィールドを追加します。価格のようなフィールドなら、コストのフィールドにも追加します。保存済みのロールの付与には明示的なフィールドの一覧が書かれているため、`server/providers/itam/reconcile-grants.ts` の `ADDED_FIELDS` にも登録します。こうすることで、既存のシステムのロールでも新しいフィールドが見えるようになります。
3. **API**：`server/routes/itam/` の API の検証（デバイスなら `device-schemas.ts`）と、対応するサービスでこのフィールドを受け付けるようにします。
4. **ページ**：`client/lib/itam/` のフィールド定義と、対応するページのフォーム、一覧、詳細に追加します。
5. **文言**：`client/locales/` の 12 の言語ファイルにフィールド名を追加します。
6. **インポート**（任意）：CSV のインポートに対応させるには、`server/providers/itam/imports.ts` の `IMPORT_SPECS` にフィールドを追加します。
7. **テスト**：API は、ログイン済み、未ログイン、権限なしの 3 つのケースをテストします。

> [!NOTE]
> フィールドを削除したり名前を変えたりするときは、保存済みのロールの付与を更新するマイグレーションも書きます。認可プラグインは起動時に保存済みの付与をすべてチェックし、存在しないフィールドを参照しているとアプリが起動できません。

**ステータスと遷移を変更する**：ライフサイクルは `server/lifecycles/` で定義されています。既存のレコードは第 1 版の定義を参照しているため、それは変更しないでください。ステータス、遷移、条件を変えるには新しいバージョンを追加し、新しいレコードでそれを使うようにします。

**テーブルを追加する**：マイグレーションでテーブルを作成し、`server/providers/itam/` に読み書きを担うサービスを書き、`server/routes/itam/` に API を追加して、ログインと権限のチェックを自分で行います。新しい種類の業務オブジェクトであれば、`collections.ts` と各言語ファイルにも追加します。ロールの設定ページには、`collections.ts` をもとに付与できる操作が並びます。この種の変更は影響範囲が広いため、コーディングエージェントに任せることをおすすめします。既存のオブジェクトの 1 つをお手本にして、`AGENTS.md` に従って追加が必要な場所をすべて洗い出させます。
