---
title: データソースの概要
description: NocoReach が接続できるデータソース、それぞれの費用と制限を知り、「データの健全性」で同期の状況を確認します。
---

NocoReach の分析は、接続したデータに基づきます。データソースはプロジェクトごとに接続し、同期したデータは自社のデータベースに保存されるため、使い続けるほど比較できる履歴が増えます。接続していないデータソースのメニューは表示されません。

![「データソース」ページ。接続済みと接続できるデータソースを分類別に表示](https://static-docs.nocobase.com/v3/apps/reach/ja-JP/connections.webp)

## データソースの一覧

| データソース | 得られるデータ | 必要なもの |
| --- | --- | --- |
| [Google（GA4、Search Console）](google.md) | トラフィック、イベント、検索パフォーマンス | Google アカウントの認可 |
| [ウェブサイトのコンテンツ](other-sources.md#website-content) | ページの一覧とサイト監査 | ウェブサイトのアドレス |
| [DataForSEO](dataforseo.md) | キーワード、競合、AI 検索、被リンクのほか、Reddit、YouTube、Google トレンド | API アカウント（従量課金） |
| [GitHub リポジトリ](other-sources.md#github-and-packages) | スター、Issue、リリース、トラフィック、Discussions | 公開リポジトリのアドレス。トラフィックと Discussions には読み取り専用のトークン |
| [npm、PyPI、Docker Hub](other-sources.md#github-and-packages) | ダウンロード数 | パッケージ名 |
| [フォーラム、Hacker News](other-sources.md#community-platforms) | トピック、投稿、コメント | フォーラムのアドレス、または製品名 |
| [X、Discord、Slack](other-sources.md#community-platforms) | 言及、メッセージ、質問 | 自分のトークン |
| [Bilibili、Xiaohongshu](other-sources.md#your-own-collector) | 動画とノート | 自分でデプロイするコレクター |
| 競合 | 新しいページと新しいバージョン | 競合のウェブサイトとリポジトリのアドレス |

エージェントの変更を公開するためのウェブサイトのソースとブログ CMS も、このページで接続します。[公開先](publishing-targets.md)を参照してください。

1 つずつ接続する代わりに、NocoReach にウェブサイトから探させたり、自分のコンピューターのエージェントに任せたりできます。[はじめる](get-started.md#connect-your-first-data-source)を参照してください。

<span id="costs-and-quotas"></span>
## 費用と制限

大半のデータソースは無料です。次のものは使用量に応じて料金がかかり、提供元に直接支払います。

- **DataForSEO**：調査ごとに料金がかかります。月額予算を設定でき、使い切ると調査は止まります。
- **X API**：読み取った投稿の数に応じて、1 件あたり約 $0.005 かかります。月間の上限を設定できます。
- **AI モデル**：トークン数に応じて料金がかかります。[使用量](agents.md#usage)を参照してください。

今月使った金額は、各データソースのパネルに表示されます。

<span id="data-health"></span>
## データの健全性

**データの健全性** には、データソースごとの更新頻度、状態、最後に成功した同期、データの最終日、次回の同期が並びます。

![「データの健全性」ページ。各データソースの状態と最後の同期を表示](https://static-docs.nocobase.com/v3/apps/reach/ja-JP/data-health.webp)

同期に失敗すると、自動で再試行します。1 日以上失敗が続いているデータソースがあると、改善機会や経過観察中の変化にそのデータが含まれないことがあります。再認可やトークンの交換など、表示された案内に従って対処してから再試行してください。
