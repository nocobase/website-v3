---
title: はじめる
description: "NocoCRM をはじめる：オンラインデモを試す、自分のコンピューターでデモデータを使って機能を知る、またはサーバーにデプロイして本番で使う。"
---

NocoCRM のはじめ方は 3 つあります。

- **オンラインデモ**：[オンラインデモ](https://solutions.nocobase.com/crm/) を開くと、デモアカウントで自動的にログインします。インストールは不要です。データはすべて架空のもので、変更できません。
- **デモデータで機能を知る**：自分のコンピューターでデモデータ入りの NocoCRM を動かします。自由に操作でき、Agent も実際に動作します。
- **本番で使う**：Docker のコマンド 1 つでサーバーにインストールするか、ソースコードからデプロイし、自社の情報と顧客データを入力して、チームのメンバーと一緒に使います。

NocoCRM はオープンソースの NocoBase 3 アプリケーションで、コードは [GitHub](https://github.com/nocobase/NocoCRM) にあります。

## デモデータで機能を知る

### コードを取得して起動する

次のどの方法でもかまいません。最初の 2 つには Node.js 24 以降と pnpm 11（`corepack enable` を実行）が必要で、データは既定で SQLite ファイルに保存されます。PostgreSQL と MySQL にも対応しています。

**コーディングエージェントに任せる**

最も簡単な方法です。NocoCRM を置くディレクトリで Claude Code、Codex、Cursor などのコーディングエージェントを開き、次のように伝えます。

```text
https://github.com/nocobase/NocoCRM から NocoCRM をインストールし、デモデータ付きで起動してください。デモデータには日本語版がないため、既定の言語は英語のままにしてください。AGENTS.md と README に従って作業してください。
```

コーディングエージェントがコードをクローンし、依存関係をインストールし、設定を生成して、デモデータ付きで NocoCRM を起動します。

**手動でインストールする**

ターミナルで次のコマンドを順に実行します。

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

デモデータは英語と簡体字中国語の 2 種類で、日本語版はありません。そのため既定の言語は英語のままにし、デモデータを英語で追加します。画面の言語は、右上のアカウントメニューから自分で日本語に切り替えられます。`APP_SAMPLE_DATA=true` は初回起動時にデモデータを追加します。

**Docker で動かす**

Docker が入っていれば、次のコマンドで、コードを取得せずに PostgreSQL とデモデータ付きの NocoCRM を起動できます。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

ほかのオプションと作成されるファイルは [Docker でインストールする](#docker-でインストールする) を参照してください。

### ログインする

起動が完了すると、コーディングエージェントがアクセスするアドレスを知らせます。Docker の場合は、インストーラーが最後に表示するアドレスを開き、表示されたアカウントとパスワードでログインします。手動でインストールした場合は、ターミナルの `Local:` で始まる行にアドレスが表示されます。既定のアドレスは `http://127.0.0.1:13000/main/` で、ポート 13000 が使用中の場合は別のポートに自動で切り替わります。ブラウザーでこのアドレスを開き、ユーザー名 `nocobase`、パスワード `admin123` でログインします。

デモデータは架空の営業チームで、通貨、タイムゾーン、業務ガイダンス、4 人のデモ営業担当者のアカウントがすでに設定されています。彼らのアカウントでログインして試すこともできます。[デモデータ](demo-data.md) を参照してください。デモデータは削除できないため、このシステムに本番のデータを入力しないでください。

### AI モデルを設定する

NocoCRM の AI 機能にはモデルサービスが必要です。新しくインストールしたシステムにはまだないため、まず **システム設定 › AI › モデル** で追加します。

![DeepSeek のサービスがあるモデルサービスのページ](/assets/apps/crm/ja-JP/models.png)

次に **AI › Agents** を開き、各 Agent のページの **設定** で、その Agent が使うモデルを選びます。選ばない場合は、モデルサービスの最初のモデルが使われます。

## 本番で使う

本番用のシステムはサーバーで動かし、新しいデータベースを使い、デモデータは入れません。ローカルで設定した内容はデプロイに引き継がれないため、以下の設定はすべてサーバー上のシステムで行います。

### Docker でインストールする

Docker が入ったサーバー（Linux、macOS、または Windows の WSL 内）なら、コマンド 1 つで NocoCRM を PostgreSQL 16 と一緒に起動できます。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

オプションは `| sh -s -- --origin https://crm.example.com` のように `sh -s --` の後ろに付けます。

| オプション | 内容 |
| --- | --- |
| `--origin <url>` | 利用者が NocoCRM を開くアドレス。例：`https://crm.example.com`。既定は `http://127.0.0.1:<ポート>`。 |
| `--port <ポート>` | サーバー上のポート。既定は 13000 で、使用中の場合は次の空いているポートを使います。 |
| `--host <アドレス>` | ポートを公開するアドレス。既定の `127.0.0.1` ではサーバー自身からしかアクセスできません。`0.0.0.0` でネットワークに公開します。 |
| `--lang zh-CN` | インストーラーの表示と NocoCRM の既定の言語を簡体字中国語にします。既定は英語です。 |
| `--version <バージョン>` | 最新ではなく指定したリリースを動かします。例：`1.0.0-beta.103`。 |
| `--dry-run` | 何も変更せず、行う内容だけを表示します。 |

インストーラーは英語か簡体字中国語で表示され、NocoCRM もその言語で起動します。各ユーザーはアカウントメニューで日本語に切り替えられます。

チームからアクセスできるようにするには、Nginx などのリバースプロキシをポートの前に置き、`--origin` に自社のドメインを指定します。[リバースプロキシを設定する](../../core/deployment/reverse-proxy.md) を参照してください。プロキシを使わない場合は `--host 0.0.0.0 --origin http://<サーバーのアドレス>:13000` を付けます。

インストールが終わると、アドレス、管理者アカウント（`admin` または `admin@example.com`）、生成されたパスワードが表示されます。パスワードは `~/.nococrm/.env` にも保存されています。ログイン後に変更してください。データベースのパスワードと暗号化キーもインストーラーが生成するため、本番運用の前にほかに設定するものはありません。

ファイルはすべて `~/.nococrm` にあります。

- `compose.yml`：2 つのコンテナーの定義。インストーラーを実行するたびに書き直されます。
- `.env`：インストーラーの設定と生成されたパスワード。設定を変えるには、そのオプションを付けてインストーラーをもう一度実行します。
- `config/config.yml`：暗号化キーを含む NocoCRM の設定。最初に一度だけ書き込まれ、その後は自由に変更できます。変更後は `docker compose -f ~/.nococrm/compose.yml restart nococrm` を実行します。
- `data/`：データベースとアップロードされたファイル。
- `backups/`：新しいバージョンの起動前に取った `data/` のバックアップ。最新の 3 つを残します。

`.env` と `config/config.yml` は `data/` と一緒に保管してください。データベースのパスワードと暗号化キーが入っています。

```bash
docker compose -f ~/.nococrm/compose.yml logs -f nococrm   # ログを見る
docker compose -f ~/.nococrm/compose.yml down              # 停止する
docker compose -f ~/.nococrm/compose.yml up -d             # もう一度起動する
```

NocoCRM を削除するには、`--uninstall` を付けてインストールコマンドを実行します。コンテナーは削除され、`~/.nococrm` は残ります。`--purge` も付けるとデータと設定も削除されます。新しいバージョンへの更新は [Docker でインストールした場合のアップグレード](upgrading.md#docker-でインストールした場合のアップグレード) を参照してください。

### ソースコードからデプロイする

ソースコードから自分でビルドする場合（コードを変更したあとなど）は、`APP_SAMPLE_DATA` を設定せずに、ほかの NocoBase アプリケーションと同じように NocoCRM をデプロイします。[デプロイ方法を選ぶ](../../core/deployment/choose-a-deployment-method.md) を参照してください。おすすめは [PM2 でデプロイする（app-installer）](../../core/tutorials/deploy-with-app-installer.md) です。Nginx などのプロキシの後ろに置く場合は [リバースプロキシを設定する](../../core/deployment/reverse-proxy.md) を参照してください。PostgreSQL または MySQL を使う場合は、ビルドの前に設定します。[PostgreSQL または MySQL を使う](#postgresql-または-mysql-を使う) を参照してください。コーディングエージェントに任せることもできます。本番運用の前に、アプリケーションの `config.yml` で、または対応する環境変数で次を設定します。

- **初期管理者**（`users.initialAdmin`、または `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：最初のログインに使うアカウントです。サンプルのパスワードは必ず変更してください。
- **暗号化キー**（`secrets.keys`、または `SECRETS_KEYS`）：NocoCRM が保存する認証情報（モデルのキー、メールボックスのトークン、WhatsApp のトークンなど）の暗号化に使います。本番運用の前に設定し、アップグレード時も変更しないでください。

### PostgreSQL または MySQL を使う

NocoCRM はデフォルトでデータを SQLite に保存し、PostgreSQL と MySQL でも動作します（MariaDB は MySQL のドライバーを使います）。データベースは最初の起動の前に決めてください。あとから変えてもデータは移らず、新しいデータベースは空の状態から始まります。

1. 空のデータベースと、その中にテーブルを作成できるアカウントを用意します。MySQL では文字セットに `utf8mb4` を使います。
2. NocoCRM のフォルダーで、そのデータベース用の設定を生成します。

   ```bash
   pnpm nocobase config init --dialect postgres   # または mysql
   ```

   NocoCRM は PostgreSQL と MySQL のドライバーを開発とテスト用にしかインストールしていないため、ビルドには SQLite だけが含まれます。このコマンドは選んだドライバーをビルドに含まれる依存関係にも移します。`config.yml` がすでにある場合、`--force` は暗号化キーごとそれを置き換えるので、キーを保存する前に行ってください。
3. [別のデータベースでアプリを作成する](../../core/developing-apps/database-configuration.md#postgresql) のとおりに `config.yml` に接続情報を入力し、`pnpm nocobase config check` で確認します。サーバーでは、環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` が `config.yml` より優先されます。
4. NocoCRM を起動するか、ビルドしてデプロイします。最初の起動でテーブルが作成されます。

### ログインして AI モデルを設定する

初期管理者でログインし、[AI モデルを設定する](#ai-モデルを設定する) の手順でモデルサービスを追加して、各 Agent のモデルを選びます。

### 自社の業務を説明する

1. **システム設定 › 一般** で通貨、業務タイムゾーン、AI 作業言語を設定し、必要に応じてリマインダーの日数を調整します。[業務設定](settings.md#一般) を参照してください。
2. **AI › Agents** ページの右上にある **業務ガイダンス** に、自社のポジショニング（何を売っているか、どのエディションと価格があるか、ターゲット顧客は誰か）を書きます。ここに書かれていない価格を、Agent が顧客に提示することはありません。[業務ガイダンス](agents.md#業務ガイダンス) を参照してください。

### メンバーを追加する

**システム設定 › ユーザー管理** でメンバーを新規作成または招待し、**営業担当** または **営業マネージャー** のロールを割り当てます。[ロールと権限](roles-and-permissions.md#メンバーを追加してロールを割り当てる) を参照してください。

### メールボックスを接続する

各メンバーが **コミュニケーション › メール** で自分のメールボックスを接続します。接続すると、顧客とやり取りしたメールが関連するレコードに表示され、Agent もフォローの際に読み取ります。[メール](mail.md) を参照してください。

### データをインポートする

既存の顧客を移行するには、リード、会社、連絡先、商談の [CSV ファイルをインポート](import-and-export.md) します。

メンバーがリードを作成し、作業を記録し始めると、[リードのフォローアップ](lead-follow-up.md) と [商談のフォローアップ](opportunity-follow-up.md) の提案が [受信トレイ](inbox.md) に順次表示されるようになります。
