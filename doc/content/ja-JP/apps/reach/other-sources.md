---
title: その他のデータソースを接続する
description: ウェブサイトのコンテンツ、GitHub リポジトリ、パッケージ、フォーラム、ソーシャルプラットフォームを接続し、自分のコレクターで Bilibili と Xiaohongshu を読み取ります。
---

Google と DataForSEO 以外のデータソースも、**設定 › データソース** で接続します。各パネルでは、まず入力した内容を確認し、読み取った内容の例を表示するので、正しいことを確かめてから接続できます。

<span id="website-content"></span>
## ウェブサイトのコンテンツ

ウェブサイトのアドレスを入力すると、NocoReach がサイトマップを読み取ってすべてのページを一覧にし、ブログとドキュメントを識別します。メインサイトとドキュメントサイトなど、最大 5 つのアドレスを入力できます。ページは週に 1 回読み込み直され、[ページ](pages-and-audit.md)とサイト監査のほか、あるテーマをすでに扱っているかどうかの判断に使われます。

<span id="github-and-packages"></span>
## GitHub とパッケージ

**GitHub リポジトリ**：公開リポジトリのアドレスを入力すると、スター、フォーク、Issue、リリースを読み取れます。訪問数、クローン数、Discussions も見るには、そのリポジトリだけを対象とした読み取り専用の fine-grained トークンを設定します。作成方法はパネルに表示されます。GitHub がトラフィックのデータを保持するのは 14 日間だけなので、早めに接続してください。

**パッケージ**：npm、PyPI、Docker Hub のパッケージの名前またはアドレスを入力します。プロジェクトごとに最大 10 件です。PyPI は過去 180 日分を提供します。Docker Hub は累計だけなので、日ごとの増加分は接続した時点から数えます。

<span id="community-platforms"></span>
## コミュニティプラットフォーム

| プラットフォーム | 接続方法 | 補足 |
| --- | --- | --- |
| フォーラム | Discourse フォーラムのアドレスを入力する | 公開カテゴリーだけを読み取り、ユーザー名は保存しない |
| Hacker News | 製品名またはドメインを最大 5 つ入力する | アカウント不要。接続後に過去約 1 年分を補う |
| Reddit | 製品名を最大 5 つ入力する | DataForSEO を通じて週に 1 回検索 |
| YouTube | 検索語を最大 5 つ入力する | DataForSEO を通じて読み取り |
| Google トレンド | 製品名を入力する。競合は **競合** ページのものを使う | DataForSEO を通じて週に 1 回調査 |
| X | X のデベロッパーコンソールで取得した Bearer Token を入力する | 投稿ごとに課金。月間の上限を設定できる |
| Discord | ボットを作成し、Message Content Intent を有効にして、サーバーに招待する | 必要な権限は View Channels と Read Message History だけ |
| Slack | 内部アプリを作成し、`xoxb-` で始まる Bot User OAuth Token を入力する | スコープ：`channels:read`、`channels:history`、`channels:join` |

Discord と Slack では、それぞれ最大 10 チャンネルを選べます。1 日に 1 回読み取り、初回は直近 14 日分が対象です。メッセージは送信者を含めずに 30 日間保存します。

製品名が一般的な言葉の場合、関係のない内容が結果に含まれます。ドメインを使うか、限定する言葉を加えると精度が上がります。

<span id="your-own-collector"></span>
## 自分のコレクター

Bilibili と Xiaohongshu には公開された読み取り用 API がないため、自分で管理するコンピューターまたはサーバーでコレクターを動かす必要があります。コレクターは公開された内容を読み取るだけで、投稿やコメントはしません。

1. NocoReach リポジトリの `collectors/` ディレクトリをそのコンピューターに置き、[Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) または [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md) の説明に従って起動します。
2. NocoReach のサーバーからコレクターにアクセスできることを確認します。リモートからのアクセスには HTTPS を使います。
3. **データソース** で該当するプラットフォームを開き、コレクターのアドレスとアクセストークン、続いて検索語を入力します。

Bilibili は毎日自動で読み取ります。Xiaohongshu はログイン済みのブラウザーが必要で、**今すぐ読み込み** をクリックしたときにだけ読み取ります。使用する前に、プラットフォームの規約と所在地の要件に適合することを確認してください。
