---
title: 最初の業務機能を開発する
metaDescription: 自然言語で Coding Agent に受注管理モジュールを作らせ、画面・データベース構造・ロール権限・通知を実機で検収する手順を学びます。
---

アプリが起動したら、プロジェクトディレクトリで Coding Agent を開き、日常の業務言葉で要件を伝えるだけで最初の業務機能を構築できます。ここでは**受注管理**（Orders）を例に、要件の伝え方から画面での検収までを一通り確認します。

## 要件の伝達と実装

### 業務ルールを伝えて設計案を確認する

テーブル名や API パス、内部プラグイン名を指定する必要はありません。**誰が使い、何を管理し、どのような権限・通知ルールにするか**だけを伝え、まず設計案を確認します。

```prompt
受注管理（Sales Orders）機能を作成してください：
- 注文番号、顧客、注文金額、割引率、ステータス（下書き、承認中、承認済み、出荷済み、完了）、担当営業、支社、注文日を管理する。
- ステータス別タブ、注文番号・顧客名での検索、支社フィルターに対応する。
- 営業担当者は新規作成でき、自分が担当する注文のみ閲覧・編集できる。営業マネージャーは全注文を閲覧でき、承認操作を実行できる（承認は機密操作として扱う）。
- 承認結果が確定したら、担当営業にアプリ内通知を送る。

まず設計案を提示し、確認してから実装してください。
```

### Coding Agent に実装させる

設計案の項目・ロール範囲・機密操作の境界を確認して承認すると、Coding Agent が `AGENTS.md` と同梱の Skills に従ってマイグレーション、API、画面、権限、通知、テストを実装します。ログイン、メニュー、権限エンジン、受信箱などの共通基盤は自動で再利用されます。

## 画面で結果を検収する

Agent の完了報告だけで判断せず、ブラウザーで次の 3 点を確認します。

### 業務ページとデータベース構造の確認

1. アプリを再読み込みし、左メニューの **Orders** を開いて一覧、ステータスタブ、検索、支社フィルター、**New order** が動作することを確認します。

![左メニューに自動追加された Orders ページ。ステータスタブ、検索、支社フィルター、新規作成に対応](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. **System settings › Database** を開き、`orders` テーブルの主キー、注文番号の一意制約、既定値（`draft`、`0`）、各フィールド型が設計通りか確認します。

![System settings › Database で orders テーブルの論理定義、主キー、一意制約、既定値を確認](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### ロール権限と行レベルデータ範囲の確認

**System settings › Roles & permissions** で営業担当ロール（`sales_rep`）を選択します。

- **Page access** で **Orders** が許可され、管理設定が閉じていることを確認します。
- **Business operations** で **Orders** の **View** が **Records I Own**、**Edit** が **Same as view** になっており、**Approve** に **Sensitive** が付いて未チェックであることを確認します。

![Roles & permissions の Business operations タブで営業担当ロールの受注権限と本人データ範囲を確認](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

最後に実際の営業担当アカウントでログインし、**System settings** が表示されないこと、自分の注文だけが見えること、承認や他人の注文へのアクセスができないことを確かめます。

### 組み込み通知の確認

**System settings › Notifications › Notification templates** で新しい通知テンプレートが自動登録されているか確認し、承認操作後に担当営業の受信箱へリンク付き通知が届くことを検証します。

## 次のステップ

- 継続開発、差し戻し、クロスモデルレビューの進め方：[継続開発と協働](../agent/workflow.md)
- 組み込み基盤の再利用チェックと部分カスタマイズ：[組み込み機能の再利用とカスタマイズ](../agent/built-in-capabilities.md)
- よく使うプロンプト集：[よく使うプロンプト](../agent/prompts.md)
