---
title: アップグレード
metaDescription: "業務リリースの更新・単一プラグイン更新・NocoBase 本体バージョンアップの違いを整理し、ローカル Agent または手動 3 方向差分で新テンプレートを安全にマージして検証・本番反映する手順を解説します。"
---

NocoBase 3 のアプリは**パッケージ依存**と**リポジトリへ展開されたテンプレートソース**（ルーティング・レイアウト・設定ファクトリ・テーマ・テスト基盤）で構成されています。NocoBase 本体のバージョンアップは**アプリのソースリポジトリ**で行い、別ブランチで新テンプレートをマージ・検証してから通常どおり本番へデプロイします。

## 3 種類の「アップグレード」を切り分ける

ひと口に「アップグレード」と言っても作業内容が異なるため、まず目的に合う手順を選びます。

| やりたいこと | 作業場所 | 手順 |
| --- | --- | --- |
| **自社で修正した業務アプリの新版を公開** | ソースリポジトリ → 本番サーバー | 再ビルドして既存のデプロイ方式で更新（[本番デプロイ](deployment/overview.md)） |
| **特定のプラグインだけ更新** | ソースリポジトリ | `pnpm nocobase plugin update <名前>` を実行（[プラグイン](../foundation/plugins.md)）、検証後にデプロイ |
| **NocoBase 本体のバージョンアップ／商用エディション切替** | ソースリポジトリ（別ブランチ）→ 検証 → デプロイ | **本ガイドの対象**：テンプレートの 3 方向マージで業務コードを保ったまま更新 |

> [!IMPORTANT]
> **`@nocobase/*` パッケージだけをまとめて最新化しないでください。** 各パッケージは独立してバージョンが進み、新バージョンではテンプレート側のコード変更も伴います。依存だけ一括更新したり新規テンプレートで上書きすると、互換性崩れや業務コード消失の原因になります。

アプリルートの `package.json` にある `nocobase` フィールドで、現在のテンプレート種別とマージ済み基準バージョンを確認できます。

```json
{
  "nocobase": {
    "templateKind": "app",
    "templatePackage": "@nocobase/app-template-default",
    "defaultTemplateVersion": "3.0.0-beta.10"
  }
}
```

- `templatePackage` はエディション系統を示します（Community：`@nocobase/app-template-default`、Professional：`@nocobase/app-template-pro`、Enterprise：`@nocobase/app-template-enterprise`）。
- `defaultTemplateVersion` はマージ済みのテンプレート版数です（業務アプリ自身の `version` とは別物）。**マージと検証がすべて完了するまでこの値は書き換えないでください。**

## アップグレード前の準備

1. **Git をクリーンな状態にして退路を確保**：未コミットの変更をコミットし、`git rev-parse HEAD` を控えたうえで必ず専用ブランチで作業します。
2. **リリースノートと互換性の確認**：Node.js（24 以上）・pnpm・DB ドライバー・独自プラグインの対応状況を確認します。
3. **本番データと旧ビルドのバックアップ**：復元可能な DB バックアップ、`config.yml`（`secrets.keys` 含む）、アップロードファイル、対応する旧イメージ／旧アーカイブを揃えます。
4. **独立した検証環境を用意**：既存データの移行検証にはバックアップを復元した検証環境を使い、本番 DB への直接接続や実通知の発火を避けます。

## Agent でアップグレードする（推奨）

プロジェクトには `.agents/skills/nocobase-app-upgrade/SKILL.md` が同梱されています（依存インストール時に自動同期。見当たらない場合は `pnpm nocobase skills sync` を実行）。ローカルの Coding Agent にまず計画を作らせ、確認してから実行してもらうのが最も確実です。

### 新しい NocoBase バージョンへの更新

アプリルートで次のプロンプトをローカル Agent に渡します（バージョンを固定したい場合は具体的な版数を指定してください）。

```prompt
現在のアプリが使用している NocoBase のバージョンを、現行チャネルの最新利用可能バージョンへアップグレードしてください。

まずファイルは一切変更せず、具体的な計画を提示してください：
- 現在のテンプレートパッケージ・基準バージョン・アップグレード先の目標バージョン（すでに最新なら不要と伝え、ダウングレードはしない）。
- 影響を受けるテンプレートファイル・依存パッケージ・設定項目・プラグイン、および plugin eject 済みの上書きファイルと、私が判断すべき変更点。
- 既存の業務機能・テーマ・権限・履歴データを維持する方法と、失敗時の復旧手順。
- 元に戻せないデータベース変更やチェックサム修復が必要かどうか。

私が計画を承認したら、プロジェクト内蔵のアップグレード Skill に沿って別ブランチでマージと検証を実施し、更新前後のバージョン・変更点・検証結果を報告してください。本番デプロイは別途確認します。
```

計画を受け取ったら、業務機能とテーマの保持、廃止プラグインの利用有無、DB への影響を重点的に確認してから進めてください。

### 商用エディションへの切り替え（Community → Pro / Enterprise）

既存アプリの業務コードとデータを保ったまま、**Community → Professional / Enterprise** または **Professional → Enterprise** へ直接切り替えられます。事前に端末から商用レジストリへログインしておきます（トークンはチャットやプロンプトに貼らないでください）。

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

そのうえでローカル Agent に依頼します。

```prompt
現在の Community アプリを Enterprise テンプレート（@nocobase/app-template-enterprise）の最新利用可能バージョンへ移行してください。

まず商用レジストリの参照権限・ベーステンプレートの互換性・変更予定を確認し、ファイル変更前に計画を提示してください。
承認後に別ブランチで既存の業務機能とデータを保持したまま移行し、Enterprise 機能ツールを同梱してください（マルチアプリやマルチポータルは自動有効化しないこと）。
```

## 手動アップグレード手順

### 基準・目標バージョンの確認とテンプレート比較

アプリルートの同一 Bash 端末で基準と目標バージョンを確定します。既定では `latest` タグを優先します（安定版リリース前は `latest` と `beta` が同一バージョンを指し、安定版公開後も `latest` を追うことで継続更新できます）。

```bash
git status --short
git rev-parse HEAD

BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
# 商用テンプレート（app-template-pro / app-template-enterprise）では以下を付与：
# --@nocobase:registry=https://pkg-v3.nocobase.com/
TARGET=$(npm view "$BASE_PACKAGE@latest" version --prefer-online)

printf 'Template: %s\nBase: %s\nTarget: %s\n' "$BASE_PACKAGE" "$BASE" "$TARGET"
```

目標が基準より新しいことを確認したらブランチを切り、基準版と目標版のテンプレートを一時ディレクトリへ展開して 3 方向比較を行います（現行プロジェクトと目標版を直接比較すると自社開発分と区別できません）。

```bash
git switch -c "chore/upgrade-nocobase-$TARGET"

WORK=$(mktemp -d)
for VERSION in "$BASE" "$TARGET"; do
  ARCHIVE=$(npm pack "$BASE_PACKAGE@$VERSION" --prefer-online --ignore-scripts --silent --pack-destination "$WORK")
  mkdir -p "$WORK/$VERSION"
  tar -xzf "$WORK/$ARCHIVE" -C "$WORK/$VERSION" --strip-components=1
done

# テンプレート側の実際の変更ファイルを確認
diff -rq "$WORK/$BASE" "$WORK/$TARGET"
```

### ソース・依存関係・eject 済みプラグインのマージ

差分が出たファイルについて `BASE → TARGET`（上流の変更）と `BASE → PROJECT`（自社カスタマイズ）を見比べながらマージします。

| 対象 | マージ方針 |
| --- | --- |
| **一般的なフレームワークファイル** | 未編集なら目標版を採用。双方で変更がある場合は業務ルート・メニュー・権限を保って手動マージ |
| **`package.json`** | 目標テンプレートに合わせて依存範囲とスクリプトを調整し、アプリ名・業務 `version`・独自依存は維持（丸ごと上書きしない） |
| **プラグイン登録** | `client/plugins.ts`・`server/plugins.ts`・`cli/plugins.ts` を合わせて確認。不要になった NocoBase パッケージは `pnpm nocobase package remove <名前>` で整理 |
| **設定とテーマ** | `config.example.yml` とテーマ基盤の更新を取り込み、実環境の `config.yml`・鍵・カスタムテーマは保持 |
| **マイグレーションとシード** | **実行済みマイグレーションの元ファイルやパスは絶対に変更しない**。データ補正は新規マイグレーションで行う |
| **`eject` 済みプラグイン上書き** | 依存導入後に `pnpm nocobase plugin eject --status` を実行し、上流変更を取り込んでから `pnpm nocobase plugin eject <プラグイン> <ユニット> --merged` と `--check` で検証 |

### Skill 同期と DB マイグレーションの事前確認

コードと依存のマージ後、依存インストールと Skill 同期を行います。

```bash
pnpm install
pnpm dedupe
pnpm nocobase skills sync
```

*(依存競合は `pnpm why <パッケージ名>` で原因を特定し、`pnpm-lock.yaml` の削除で回避しないでください。)*

**独立した検証環境**で新バージョンを初回起動する前に、2 つの読み取り専用チェックを実行します（追加接続がある場合は `--connection <接続名>` を指定）。

```bash
pnpm nocobase db apply --dry-run --json
pnpm nocobase db repair --dry-run --json
```

- `db apply --dry-run` は未適用のマイグレーションとシードを一覧表示します。
- `db repair --dry-run` は実行済みマイグレーションのチェックサム差分を検出します。差分が出た場合はリリースノートで理由を確認し、安易に `--dry-run` を外して実行しないでください。

バックアップと確認が済んだら検証環境へマイグレーションを適用します。

```bash
pnpm nocobase db apply --json
```

## 検証・本番反映とロールバック時の注意点

1. **プロジェクト全体の検証**：すべて通過した時点で `package.json` の `nocobase.defaultTemplateVersion` を目標バージョンへ更新します（商用版は `upstreamTemplateVersion`／`upstreamTemplateCommit` も更新）。

```bash
pnpm check
# パッケージ検証・OpenAPI 検証・lint・format:check・typecheck・test・build を順に実行
```

2. **画面と業務の動作確認**：`pnpm dev` で起動し、管理者・一般ユーザーのログイン、既存データの閲覧と更新、ファイル送受信、主要プラグイン機能、再起動後のデータ保持を確認します。
3. **既存方式で本番へデプロイ**：アップグレードブランチとロックファイルをコミットしてマージ・再ビルドし、元のデプロイ方式で更新します。
   - [Docker でデプロイ（手動での新バージョンデプロイ）](deployment/docker.md#手動での新バージョンデプロイ)
   - [PM2 でデプロイ（手動での新バージョンデプロイ）](deployment/pm2.md#手動での新バージョンデプロイ)
4. **ロールバックの注意点**：
   - コードを旧版へ戻しても適用済み DB マイグレーションは自動撤回されません。旧版が新スキーマと非互換な場合は、停止後に更新前の DB・ファイル・設定・旧ビルドを一括復元してください。
   - `app-installer` で本番更新する際にチェックサム修復が必要な場合は、**事前に手動で `db repair` を実行しないでください**。`app-installer upgrade` の事前計画が返す `--repair-checksums <token>` を使うことで、修復前に安全な停止バックアップが取得されます。

## 関連ドキュメント

- 新バージョンのビルドと本番反映：[本番デプロイ](deployment/overview.md)
- 個別プラグインの有効化・修復・更新：[プラグイン](../foundation/plugins.md)
- アップグレード前後の `config.yml` 確認：[アプリ設定](configuration.md)
- 開発者向けアップグレードリファレンス：[開発 › NocoBase のアップグレード](../../core/developing-apps/upgrade-nocobase-core.md)
