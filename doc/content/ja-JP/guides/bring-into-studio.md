---
title: プロジェクトを Studio に取り込む
metaDescription: itam-lite を NocoBase Studio に取り込み、エージェントチームが開発を進められるようにします。
deprecated: true
---

システムの最初のバージョンができると、継続的に改修するフェーズに入ります。

1. すでに作った機能を改善し、バグを修正する。
2. 新しい機能モジュールをシステムに追加する。

1 人で複数のタスクを並行して進めると、いくつものエージェントのセッションを行き来する必要があり、エージェントの出力が速いほど、その人への負担は大きくなります。複数人で開発すると、要件の背景、業務資料、プロジェクトの経験があちこちに散らばりがちです。別の担当者やエージェントが引き継ぐと、そのコンテキストの多くが失われるおそれがあります。これに対処するため、NocoBase は、人とエージェントが協働する開発をガバナンスするための NocoBase Studio を作りました。

![Studio の My issues：あなたを待っているものが先頭に表示されます](https://static-docs.nocobase.com/20261028173135810.png)

> [!NOTE] 無料の Studio コミュニティ版で本パートを完了できます
> 自分のコンピューターで手軽に試す場合は[Studio をインストールして使う](../getting-started/collaborate-with-studio.md)、チーム向けにデプロイする場合は[インストールの概要](../studio/setup/install.md)、Core から Studio へ切り替えるタイミングは[おすすめの始め方](../getting-started/from-core-to-studio.md)を参照してください。複数ロールのワークフロー、デプロイ承認、品質管理などの高度な機能はプロフェッショナル版またはエンタープライズ版に含まれます（詳しくは[エディションを選ぶ](../studio/setup/install.md)を参照してください）。

## 1. エージェントに Studio をセットアップさせる

[インストールの概要](../studio/setup/install.md)に沿って、ローカルのコーディングエージェントにデプロイと設定を任せます。既存の itam-lite リポジトリは次のステップで接続します。本人によるサインインや承認が必要な場合は、エージェントの案内に従って操作してください。

**完了の条件**：Studio にサインインでき、ランタイムがオンラインで、利用可能なエージェントがあること。

## 2. itam-lite にひも付いたプロジェクトを作成する

itam-lite のディレクトリで、コーディングエージェントに次のように伝えます。

```prompt
nb-studio を使って、Studio に itam-lite という名前のプロジェクトを作成し、現在のリポジトリにひも付けてください。初期化はしないでください。終わったらプロジェクトのアドレスを教えてください。
```

その他のオプションについては、[プロジェクトを作成する](../studio/setup/new-project.md) を参照してください。

**完了の条件**：プロジェクトページが開き、**Project settings › Code repositories** に itam-lite が表示されていること。

## 3. PR プレビュー用に CI を接続する（任意）

接続すると、すべての PR がプレビューとしてデプロイされ、検収時にタスクページから開いて試せるようになります。

プロジェクトの **Settings › Code repositories** を開き、itam-lite の **Checks** の行で **Edit** をクリックします。

![プロジェクト設定の Code repositories。Checks の行を編集できます](https://static-docs.nocobase.com/20261030-studio-code-repositories.webp)

**Show prompt** をクリックし、コーディングエージェントにコピーします。エージェントが CI ファイルをコミットし、シークレットを保存して、PR を作成します。詳しくは [CI を接続する](../studio/configure/checks.md) を参照してください。

![チェックの設定：トリガーとアプリを選び、プロンプトをエージェントに渡します](https://static-docs.nocobase.com/20261030-studio-checks-dialog.webp)

**完了の条件**：この PR をマージしたあと、**Checks** の行が接続済みと表示され、以降に作成された PR ではタスクページからプレビューを開けること。
