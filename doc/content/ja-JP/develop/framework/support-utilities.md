---
title: キャッシュ、ストレージドライバ、ログ、ID 生成
metaDescription: "@nocobase/caching、@nocobase/drive、@nocobase/logging、@nocobase/snowflake のホストサービス組み込み、設定、運用の境界を解説します。"
---

NocoBase 3 は、ホストのサービストークンを通じて 4 つの共通サーバー基盤を提供します。`@nocobase/caching`（`cachingToken`）、`@nocobase/drive`（`driveManagerToken`）、`@nocobase/logging`（`loggingToken`）、`@nocobase/snowflake`（`idGeneratorToken`）です。アプリとプラグインは、リクエストごとに単独のインスタンスを作成せず、ホストのインスタンスを再利用します。

## キャッシュ

`@nocobase/caching` は、名前空間付きのキャッシュ、カウンター、ブルームフィルターを提供します。アプリは `@nocobase/app-server/caching` の `cachingToken` でホストのインスタンスを共有します。キャッシュは読み取りを速くするもので、正式な業務データの保存先ではありません。

### アプリとプラグインの組み込み

キャッシュの Provider は、アプリの設定から共有のサービスを作成します。アプリやプラグインのサーバーの Provider は、`app.container` でこのヘルパーを呼び出し、キャッシュを業務サービスに渡せます。

```ts
import { cachingToken } from '@nocobase/app-server/caching';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderSummaryCache(container: ServiceResolver) {
  return container.resolve(cachingToken).getCache({
    namespace: '@example/orders:summary',
    defaultTtl: '30s',
  });
}
```

読み取りには `cache.wrap(key, loader)` を使い、データの変更がコミットされたら影響を受けるキーを無効にします。アプリとプラグインは、ホストの Caching を自分で破棄してはいけません。後片付けを担うのは、単独のインスタンスを作成した場合のその作成者だけです。

### キャッシュの読み取り、名前空間、そのほかの機能

この単独の例は、既定のメモリのドライバーを使います。

```ts
import { createCaching } from '@nocobase/caching';

const caching = createCaching();
const cache = caching.getCache({ namespace: 'orders:summary', defaultTtl: '30s' });
try {
  const summary = await cache.wrap('today', async () => ({ count: 3 }));
  console.log(summary.count);
  await cache.delete('today');
} finally {
  await caching.dispose();
}
```

アプリのプラグインは、リクエストごとにインスタンスを作成して破棄するのではなく、ホストの Caching を解決します。`get()` はキャッシュにない場合に `undefined` を返し、`set()` は書き込み、`delete()` は無効にし、`take()` は読み取って削除します。`wrap()` は、ないデータを読み込み、このプロセス内での同じキーへの並行した読み込みをまとめます。TTL の数値はミリ秒で、設定では `30s` のような文字列も受け付けます。正確さが重要な読み取りでは、有効期限だけに頼らず、書き込み時に無効化または更新してください。

名前空間はモジュールを分けるもので、テナント、ユーザー、権限の範囲を自動で分けるものではありません。絞り込まれたデータでは、それらの次元をキーに含めるか、権限による違いのない公開のデータだけをキャッシュしてください。権限が変わったら、影響を受けるエントリーを無効にします。

Provider の初期化のオプションは最初の使用時に固定され、互換性のない設定は失敗します。組み込みの `memory` ドライバーはプロセス内に閉じています。独自のドライバーは `registerCachingDriver()` で登録します。文字列を `redis` に変えるだけでは、存在しないドライバーはインストールされません。

`getCounter()` はアトミックなインクリメントに対応し、最初の作成時に TTL を適用します。`getBloomFilter()` は確率的な所属の確認に対応しています。ブルームフィルターの陽性の結果は誤りのことがあり、引き続き正式な検索が必要です。

`wrap()` によるまとめは分散ロックではなく、支払いや在庫の変更が一度だけ実行されることは保証できません。業務上の制約とトランザクションはデータベースに保ってください。終了時に Provider を破棄するのはホストで、単独の呼び出し側は `dispose()` を担います。

## ファイルストレージとドライバー

`@nocobase/drive` はストレージのドライバーを提供します。ホストは `@nocobase/app-server/drive` の `driveManagerToken` でマネージャーを公開します。ファイルプラグインは、レコード、アップロード、ダウンロード、アクセス制御を加えます。

### ディスクを設定する

```ts
// server/config/drive.ts
import { defineAppConfig } from '@nocobase/app-server/config';
import type { AppDriveConfig } from '@nocobase/drive';

export default defineAppConfig<AppDriveConfig>(({ paths }) => ({
  default: 'local',
  disks: {
    local: {
      driver: 'fs',
      location: paths.storage('files'),
      visibility: 'private',
    },
  },
}));
```

`default` はディスクを選び、`disks` は利用できるディスクを宣言します。マネージャーを解決し、`drive.use('local')` でディスクを選んで、そのファイルのメソッドを呼び出します。業務の設定がディスク名を参照することがあるため、ディスクの名前を変えるときはそれらの参照も更新してください。

| ドライバー | 主な設定 | 用途 |
| --- | --- | --- |
| `fs` | `location`、`visibility`、任意の `url` | ローカルまたはマウントした共有のファイルシステム |
| `s3` | バケット、リージョン、認証情報、任意のエンドポイント | S3 と互換サービス |
| `oss` | バケット、リージョン、認証情報 | Alibaba Cloud OSS。サポートされている RAM Role の設定を含む |

サーバーの認証情報は、ブラウザーではなく、設定と環境変数で渡してください。ファイルのキーは業務の層で生成して検証し、ユーザーの生の入力をファイルシステムの絶対パスとして扱わないでください。

### アプリとプラグインでのファイルの操作

アプリがディスクの設定を提供します。アプリとプラグインは、同じマネージャーのトークンを解決します。このヘルパーは、業務で生成したテキストを既定のディスクに書き込みます。

```ts
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function writeOrderExport(
  container: ServiceResolver,
  key: string,
  content: string,
): Promise<string> {
  const disk = container.resolve(driveManagerToken).use();
  await disk.put(key, content);
  return key;
}
```

`key` は、たとえば `exports/orders/<id>.csv` のようにサーバーで生成し、あとで探せるようディスク名とファイルのキーを保持します。`get(key)` は内容を読み取り、`delete(key)` はファイルを削除します。エクスポートを作成する前に、業務操作を認可してください。

このヘルパーはストレージのオブジェクトを書き込むだけです。ファイルプラグインのレコードも公開の URL も作成しません。アップロード、レコード、アクセスの一連の流れには、ファイルプラグインを使います。プラグインは、リクエストごとにマネージャーを作成するのではなく、ホストのディスクの設定を再利用します。

### ストレージの境界、デプロイ、テスト

`visibility: 'private'` は、OS の権限を設定したり、公開された HTTP のディレクトリを保護したりはしません。`url` は URL を組み立てるだけで、ダウンロードのエンドポイントはマウントしません。既定のファイルシステムのドライバーには、署名付きのダウンロードやアップロードの URL が組み込まれていません。非公開のファイルには、ファイルプラグインの認可されたダウンロードの API を使うか、独自のルートで身元とリソースのチェックを強制します。オブジェクトストレージの署名はドライバーに依存し、すべてのディスクが同じ機能を持っているわけではありません。

ホストは、起動時に設定されたファイルシステムのディレクトリを用意します。単独の呼び出し側は、自分でストレージを用意します。複数のインスタンスには、共有のボリュームかオブジェクトストレージが必要です。

`storage/files` は業務データです。データベースのファイルのメタデータと一緒にバックアップしてください。メタデータを削除してもオブジェクトは削除されず、その逆も同様です。再試行と孤立したファイルの片付けを計画してください。テストでは、実際のファイルではなく一時的なディスクやフェイクを使います。アプリレベルの機能については [プラグイン管理](../app/capabilities/plugin-management.md) を参照してください。

## ログ

`@nocobase/logging` は、構造化された記録、取得元のラベル、出力先、ローテーションを提供します。アプリでは `@nocobase/app-server/logging` から `loggingToken` を解決します。

### 構造化された業務コンテキストと共有ログ

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderLogger(container: ServiceResolver) {
  return container.resolve(loggingToken).getLogger('@example/orders');
}
```

返されたロガーを使います。たとえば `logger.info({ orderId }, 'Order submitted')` や `logger.error({ err: error, orderId }, 'Order submission failed')` です。すべてを文字列に埋め込むのではなく、検索できるフィールドをオブジェクトに入れます。

`getLogger(source)` に渡す取得元は `logger` フィールドになり、別のファイルを自動で選ぶわけではありません。引数なしの取得元は通常 `system` で、既定のファイル名の語幹は `app` のままです。

アプリやプラグインの Provider から `app.container` を `orderLogger()` に渡し、ロガーを業務サービスに注入します。`logger` フィールドで絞り込めるよう、固定のパッケージ名やモジュール名を使います。出力先、レベル、ローテーションはアプリが管理します。プラグインは、共有のログのサービスを設定し直したり閉じたりしません。

リクエスト、ジョブ、スケジュールでは、コンテキストが異なることがあります。必要に応じて業務の ID と相関 ID を明示的に渡してください。HTTP のコンテキストがバックグラウンドの作業に自動で付いていくことはありません。業務のテストでは、記録するロガーを代わりに注入して、フィールドとエラーの経路を確認できます。ファイルのローテーションは、出力の統合テストで確認します。

### 出力先、ローテーション、データの扱い

```yaml
logging:
  level: info
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  console:
    enabled: true
    pretty: false
  loggers:
    request:
      file:
        name: request
```

ファイルは常に JSON Lines です。`console.pretty` が影響するのはターミナルだけです。アプリのログは永続的な `storage/logs/` に置かれ、取得元の名前でディレクトリは変わりません。この例では、リクエストの記録を専用のファイルに振り分け、ほかの取得元は app のファイルを共有します。

ファイルは UTC の日付の境界と、セグメントの上限でローテーションします。保持日数と合計サイズの予算は、ディレクトリ内のログファイルが対象です。各ディレクトリは 1 つのプロセスが所有すべきで、ローテーションの状態はプロセス間で調整されません。ホストされたアプリでは、App Host の出力の方針と身元の結び付けが優先されます。

リクエストからタスクまでを追跡できるよう、相関 ID、業務レコードの ID、取得元、エラーのオブジェクトを残します。起動の詳細やリクエストの開始の情報には一時的に debug を使い、そのあとで適切なレベルに戻します。

パスワード、Cookie、トークン、個人のレコード全体、ファイルの内容を意図的にログに記録しないでください。組み込みの伏せ字の処理は、フィールドの慎重な選択の代わりにはなりません。診断のログには保持の方針が必要で、永続的な業務の監査記録の代わりにはなりません。ホストは終了時に後片付けを待ちます。単独で使う場合は、ライフサイクルを自分で担います。デプロイ時はログのディレクトリを残し、ディスクの使用量を監視してください。

## ID の生成

`@nocobase/snowflake` は、時刻の順に並ぶ、JavaScript で安全な整数の ID を生成します。アプリは `@nocobase/app-server/id-generator` の `idGeneratorToken` で生成器を共有します。

### ホストの生成器と設定

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import type { ServiceResolver } from '@nocobase/service-provider';

export function nextOrderId(container: ServiceResolver): string {
  return container.resolve(idGeneratorToken).generateString();
}
```

`generate()` は安全な整数を、`generateString()` はその文字列表現を返します。API とデータベースのフィールドの型はそろえてください。サードパーティの任意の大きさの ID を、JavaScript の数値に強制的に変換しないでください。

単独の呼び出し側は `new SnowflakeIdGenerator({ workerId })` を作成できます。呼び出すたびに作り直すと同じ秒の中でシーケンスがやり直されるため、1 つのインスタンスを再利用してください。

アプリとプラグインは、サービスや Provider を通じて `app.container` を渡し、ホストの生成器を共有します。ワーカーはデプロイの設定で割り当てます。プラグインがそれぞれ同じワーカーで生成器を作成してはいけません。ブラウザーのコードは、サーバーで新しいレコードの ID を生成する業務 API にリクエストします。

```yaml
snowflake:
  workerId: 1
```

この例は 1 つのインスタンスを設定しています。インスタンス間では異なる値を割り当ててください。業務のテストでは、固定のシーケンスの生成器を代わりに注入できます。アルゴリズムのテストでは、独立した生成器を使って、同じ秒のシーケンス、時計の巻き戻り、境界値を確認します。

### ワーカー、時計、業務の境界

この実装は、秒単位の時刻、5 ビットのワーカー、16 ビットのシーケンスを使います。ワーカー ID は 0〜31 の範囲で、`snowflake.workerId` または `SNOWFLAKE_WORKER_ID` で設定します。同じ ID 空間で並行して動く生成器には、別々のワーカー ID が必要です。設定が自動でそれを割り当てることはありません。

1 秒のシーケンスを使い切った場合、時計が最後に生成した時刻より前に戻った場合、安全な整数の範囲を超えた場合は、黙って重複を生成するのではなく例外を投げます。安定した時計とワーカーの割り当てでデプロイしてください。ワーカーを短時間で再起動する場合も、同じ秒のシーケンスの再利用を考慮する必要があります。データベースの一意制約は残しておきます。

時刻の順序は、厳密なグローバルなコミットの順序ではありません。異なるワーカーの ID は、トランザクションの順序を証明しません。ID は時刻とワーカーの情報を明らかにするため、予測できない認証情報ではありません。パスワード再設定のリンク、セッションのシークレット、API トークンに Snowflake を使わないでください。データベースのキー、業務の番号、外部向けのランダムな識別子には、それぞれ別の仕組みを使うことがあります。ID を生成しても、認可の代わりにはなりません。

## インターフェースと実装

- [キャッシュのサービス](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/caching.ts)
- [キャッシュの取り決め](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/types.ts)
- [キャッシュドライバーの登録](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/drivers.ts)
- [ホストのキャッシュサービスの取り決め](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/caching/token.ts)
- [ディスクの設定](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/src/types.ts)
- [ファイルシステムの組み込み](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/skills/nocobase-drive/references/fs.md)
- [ホストのドライブの Provider](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/drive/provider.ts)
- [ホストのドライブサービスの取り決め](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/drive/token.ts)
- [ログの設定と保証](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/logging/README.md)
- [ホストのログサービスの取り決め](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/logging/token.ts)
- [Snowflake の実装](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/snowflake/src/snowflake.ts)
- [ホストの ID のサービス](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/id-generator/provider.ts)
