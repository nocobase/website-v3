---
title: サービスコンテナ、トークン、DI
metaDescription: "@nocobase/service-provider のサービスコンテナ、トークン、依存性注入、クライアントとサーバーへの組み込み、ServiceProvider のライフサイクルを解説します。"
---

サービスコンテナは、利用側と組み立てを切り離します。利用側はインターフェースとトークンに依存し、アプリの組み立てが実装を選びます。`@nocobase/service-provider` は、同じコンテナ、トークン、`ServiceProvider` のライフサイクルの仕組みを、クライアントとサーバーのアプリおよびプラグインに提供します。ブラウザーとサーバーはそれぞれ別のコンテナとインスタンスを所有し、取り決めを共有してもネットワークをまたいでインスタンスが共有されることはありません。

業務の動作は Service に、登録とリソースのライフサイクルは Provider に置きます。呼び出し元が 1 つだけの純粋な関数には、通常コンテナは必要ありません。複数の入口が動作を共有する場合、実装を差し替える必要がある場合、リソースの起動や後片付けの管理が必要な場合に、`ServiceProvider` を使います。

## ServiceContainer API

### 登録と解決

```ts
import { ServiceContainer, createServiceToken } from '@nocobase/service-provider';

interface Titles { normalize(value: string): string }
const titlesToken = createServiceToken<Titles>('example.titles');
const container = new ServiceContainer();
container.singleton(titlesToken, () => ({ normalize: (value) => value.trim() }));

const titles = container.resolve(titlesToken);
console.log(titles.normalize('  Order  ')); // Order
```

この単独の例は独自のコンテナを作成します。アプリのコードでは、ページ、リクエスト、プラグインごとにグローバルなコンテナを作成するのではなく、既存の `app.container` を使います。

| メソッド | 動作 |
| --- | --- |
| `instance(token, value)` | 既存の値を結び付ける |
| `singleton(token, factory)` | 最初の解決時に同期で作成し、インスタンスを再利用する |
| `resolve(token)` | 解決する。依存関係がない場合や循環している場合は例外を投げる |
| `has(token)` | 作成せずに結び付けがあるかを確認する |
| `resolveIfCreated(token)` | 既存のインスタンス、または `undefined` を返す |

### 依存関係を与える

シングルトンのファクトリーはリゾルバーを受け取ります。そこで依存関係を解決し、業務のコンストラクターに渡すと、テストではアプリのオブジェクトなしに代わりのものを渡せます。

ファクトリーは同期です。接続などの非同期のリソースは、Promise をサービスとして結び付けるのではなく、`ServiceProvider` のライフサイクルのフックで確立します。

### 範囲と失敗

シングルトンは 1 つのコンテナ内で 1 つという意味で、デプロイ全体やすべてのブラウザーのウィンドウで 1 つという意味ではありません。リクエストごとの範囲は自動では作られないため、身元、トランザクション、キャンセルのシグナルは明示的に渡します。

重複した結び付けと循環した依存関係は失敗します。失敗したファクトリーは、自動で再試行せずに失敗の状態を保ちます。復旧できる接続には、サービスの中で明示的な復旧の方針が必要です。

## サービスの取り決めとトークン

サービスの取り決めは利用側が何をできるかを定め、トークンはコンテナの中でその実装を見つけます。両方を公開のモジュールからエクスポートすると、アプリ、プラグイン、テストは、非公開のクラスをインポートせずに取り決めを共有できます。

### 固定の入口を定義する

```ts
import { createServiceToken } from '@nocobase/service-provider';

export interface TitleService {
  normalize(value: string): string;
}

export const titleServiceToken =
  createServiceToken<TitleService>('@example/orders/title-service');
```

利用側が `TitleService` に依存していれば、実装は変えられます。取り決めとトークンは、提供側の公開のクライアントまたはサーバーの入口から再エクスポートし、利用側ではそのパッケージを依存関係として宣言します。

### オブジェクトの識別とパッケージ境界

`createServiceToken()` を呼び出すたびに、新しいオブジェクトが作られます。文字列が同じでも、トークンが同じになるわけではありません。作り直すのではなく、元のエクスポートされたトークンをインポートしてください。

重複したインストール、非公開の深いインポート、バンドルによって、実行時のコピーが複数できることがあります。共有の依存関係は peer の範囲でそろえ、重複とパッケージの exports を確認してください。

### 取り決めの設計、進化、代わりのもの

業務データを返し、非同期の動作、エラー、リソースの所有を明記します。すべてのメソッドで Application 全体、Hono の Context、コンポーネントのインスタンスを要求すると、サービスがホストに結び付いてしまいます。

クライアントとサーバーでデータの型は共有できますが、トークンがネットワーク越しに解決されることはありません。ブラウザーのサービスは、API クライアントでリモートの操作を実装します。共有のインターフェースが、サーバーの非公開の依存関係をブラウザーのバンドルに引き込んではいけません。

必須の新しいメソッドや、戻り値の意味の変更は利用側に影響するため、バージョンとテストを調整する必要があります。コンテナは重複した結び付けを拒否します。動いている登録を上書きするのではなく、組み立ての段階でテスト用の代わりのものを選んでください。

## クライアントとサーバーの組み込み

| 場所 | 登録 | 利用 |
| --- | --- | --- |
| アプリのクライアント | アプリのクライアントの ServiceProvider。ランタイムで接続する | React では `useService()`、通常のサービスではコンストラクターの引数 |
| プラグインのクライアント | `client/plugin.ts` の `serviceProviders` | 公開のトークンをインポートし、現在のクライアントのコンテナを使う |
| アプリのサーバー | アプリの Provider の集約。ランタイムで接続する | `app.container.resolve()` で解決し、依存関係を業務コードに渡す |
| プラグインのサーバー | `server/plugin.ts` の `serviceProviders` | ホストのコンテナと、アプリが管理するライフサイクルを使う |

アプリの Provider は、一般に `client/service-provider.ts` と `server/providers/index.ts` に集めます。現在のランタイムが参照しているファイルに従ってください。ファイルが存在するだけでは登録されません。組み込みの手順については、[クライアントのサービス](../app/client/client-services.md)、[サービスと Provider](../app/server/services-and-providers.md)、[マニフェストとエクスポート](../plugins/start/manifest-and-exports.md) を参照してください。

### クライアントのサービスと購読可能な状態

クライアントのサービスは、ページをまたぐ業務の動作、リクエストのラッパー、共有の状態を持ちます。コンポーネントはそれを表示し、サービスは独立して呼び出せる動作を公開します。フォームの一時的な入力は、通常コンポーネントや React Context に置きます。

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreference {
  private value = false;
  private listeners = new Set<() => void>();
  getSnapshot = () => this.value;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  set(value: boolean) {
    if (value === this.value) return;
    this.value = value;
    for (const listener of this.listeners) listener();
  }
}
export const compactToken = createServiceToken<CompactPreference>('orders.compact');

export class CompactServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'orders.compact';
  register() {
    this.app.container.singleton(compactToken, () => new CompactPreference());
  }
}

export function useCompact() {
  const service = useService(compactToken);
  const value = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { value, set: (next: boolean) => service.set(next) };
}
```

`CompactServiceProvider` を、アプリのクライアントの `serviceProviders` か、プラグインの提供内容の配列に追加します。コンポーネントは `useCompact()` を呼び出して設定を読み取り、更新します。

`useService()` はサービスを解決するだけで、購読はしません。`useSyncExternalStore` は更新を React に接続し、アンマウント時にリスナーを削除します。値が変わらない間、スナップショットは安定している必要があります。読み取りのたびに新しいスナップショットのオブジェクトを作ると、不要な更新が起きることがあります。

**サーバーを呼び出す：** `useApiClient()`、`apiClientToken`、コンストラクターの注入で、設定済みの HTTP クライアントを使います。キャンセルのシグナルをリクエストに渡し、読み込み、失敗、再試行は UI で扱います。ブラウザーにキャッシュした権限やユーザーのオブジェクトは、サーバーの認可ではありません。身元が変わったら、身元に固有の状態とリクエストのキャッシュをクリアしてください。

**所有とテスト：** この例はメモリ上の状態だけを保存します。接続とグローバルなリスナーは Provider が、ローカルな購読はコンポーネントが所有します。シングルトンの共有、更新後の再レンダリング、リスナーの後片付けをテストします。

関連：[HTTP ルート、ミドルウェア、Repository ルート、API Client](http-and-repository-routes.md) と [概要とランタイムライフサイクル](overview-and-runtime.md)。

### サーバーのサービスとリクエスト境界

サーバーのサービスは業務ルールをまとめ、HTTP、CLI、バックグラウンドの作業が同じ動作を共有できるようにします。入口は入力を検証して身元を確定し、データのポリシーと業務上の制約は呼び出しの連鎖を通じて明示的に渡します。

次の例は、`id` と `title` のフィールドを持つ `orders` コレクションを前提にしています。

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrdersService {
  constructor(private readonly database: DatabaseManager) {}

  async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}
```

`ServiceProvider` が `databaseManagerToken` を解決して `OrdersService` に注入し、業務のトークンを登録します。ルートはサービスを解決し、リクエストの入力をそのまま信頼したポリシーではなく、認可から導いたポリシーを渡します。

**リクエストの状態をシングルトンに置かない：** 現在のユーザー、トランザクション、リクエストの入力をサービスのフィールドに保存しないでください。並行した呼び出しが互いに上書きするおそれがあります。それらは引数として渡します。サービスを Web フレームワークに結び付けるのではなく、ルートの境界で HTTP の Context を小さな業務のコンテキストに変換します。

**トランザクションと外部への影響：** 複数ステップのアトミックな書き込みでは、トランザクションを作成し、そのコールバックの接続から Repository を取得します。コールバックが終わったあとでその接続を使わないでください。メール、HTTP の呼び出し、キューへの投入は、通常データベースと一緒にはロールバックされません。業務に合った再試行と冪等性の識別子を用意して、コミット後に行うようにします。データベースのコミットと通知の配信は別々の結果であり、確実な配信が必要な場合は、明示的に保存した保留中の作業と復旧が必要です。

**複数の入口とテスト：** CLI とバックグラウンドのタスクには、ブラウザーの身元がありません。管理者のアクセスを前提にするのではなく、その実行の主体と、許可するデータの範囲を定めてください。ルールはユニットテストで、ポリシー、トランザクション、並行性は実際のデータベースのテストで確認します。[サービスと Provider](../app/server/services-and-providers.md) と [データベースエンジンとクエリ構文](database-engine.md) を参照してください。

## ServiceProvider のプラグイン例とライフサイクル

ランタイムごとのプラグインへの組み込みについては [クライアントのサービスと国際化](../plugins/client/services-and-i18n.md) と [業務サービスと権限](../plugins/server/services-and-permissions.md) を、タスクのリソースについては [バックグラウンドジョブと国際化](../plugins/server/background-jobs-and-i18n.md) を参照してください。React のコンポーネントの Context は [React の Context と Provider](../plugins/client/context-and-providers.md) で別に扱います。

### ServiceProvider を含むプラグインを用意する

エージェントを使う場合は、次のように構成を依頼できます。

```text
お知らせの機能の ServiceProvider を整理してください。Server には再利用できるテキストのプレビューのサービスを、
Client には共有のレイアウトの設定を置きます。それぞれを自分のコンテナに登録し、
Token と公開の入口を明確にして、遅延生成とインスタンスの再利用をテストしてください。
```

この例の名前は `notice-services` です。コマンドはアプリのルートで実行し、ファイルのパスは `packages/app-plugin-notice-services/` からの相対パスです。

```bash
pnpm create @nocobase/plugin@beta notice-services --with server.service-providers --with client.service-providers
```

ひな形は、両側の Provider、集約のファイル、宣言をつなぎます。サービスを実装する間も、それらのつながりは保ってください。

### Server：取り決め、Token、実装、登録

`server/tokens.ts` を置き換えます。

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}
export interface NoticeServicesService {
  preview(text: string): NoticePreview;
}
export const noticeServicesServiceToken: ServiceToken<NoticeServicesService> =
  createServiceToken<NoticeServicesService>(
    '@nocobase/app-plugin-notice-services/service',
  );
```

`server/services/notice-services.ts` を置き換えます。

```ts
import type { NoticePreview, NoticeServicesService } from '../tokens.js';

export class DefaultNoticeServicesService implements NoticeServicesService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

`server/providers/notice-services.ts` では、生成された登録のパターンを保ちます。

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultNoticeServicesService } from '../services/notice-services.js';
import { noticeServicesServiceToken } from '../tokens.js';

export interface NoticeServicesProviderApplication {
  readonly container: ServiceContainer;
}

export class NoticeServicesProvider extends ServiceProvider<NoticeServicesProviderApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';

  public override register(): void {
    this.app.container.singleton(
      noticeServicesServiceToken,
      () => new DefaultNoticeServicesService(),
    );
  }
}
```

`singleton` は最初に解決したときに値を作り、1 つのアプリのコンテナの中では同じインスタンスを返します。`instance(token, value)` は既存の値を登録します。ファクトリーは同期的です。非同期の準備はライフサイクルのメソッドで行います。

`server/providers/index.ts` は Provider のコンストラクターをエクスポートし、`server/plugin.ts` がそれらを `serviceProviders` として提供します。その配列の中で Provider をインスタンス化したり、モジュールのインポート中に接続やタイマーを始めたりしないでください。

ルートやほかの Provider は `app.container.resolve(noticeServicesServiceToken)` で解決します。ほかのプラグインに機能を公開するには、`server/index.ts` の既定のエクスポートを保ち、次を追加します。

```ts
export { noticeServicesServiceToken } from './tokens.js';
export type { NoticeServicesService, NoticePreview } from './tokens.js';
```

利用側は `@nocobase/app-plugin-notice-services/server` から元の Token をインポートします。同じ文字列で Token を作り直すと、別のものとして扱われます。同じものが重複しないよう、共有の `@nocobase/service-provider` のランタイムは peer として宣言します。

### Client：独自のサービスとコンテナ

`client/services/preferences.ts` を作成します。

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreferences {
  isCompact(): boolean;
  setCompact(value: boolean): void;
}
export const noticePreferencesToken: ServiceToken<NoticePreferences> =
  createServiceToken<NoticePreferences>(
    '@nocobase/app-plugin-notice-services/preferences',
  );

export class DefaultNoticePreferences implements NoticePreferences {
  private compact = false;
  public isCompact(): boolean {
    return this.compact;
  }
  public setCompact(value: boolean): void {
    this.compact = value;
  }
}
```

`client/providers/notice-services.ts` を置き換えます。

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  DefaultNoticePreferences,
  noticePreferencesToken,
} from '../services/preferences.js';

export class NoticeServicesServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';
  public override register(): void {
    this.app.container.singleton(
      noticePreferencesToken,
      () => new DefaultNoticePreferences(),
    );
  }
}
```

`client/providers/index.ts` と `client/plugin.ts` の登録は保ちます。既存の React のコンポーネントでは、`@nocobase/app-client` の `useService(noticePreferencesToken)` を呼び出します。通常の関数では、サービスを引数として受け取れます。グローバルなコンテナの変数は避けてください。

この設定は現在のブラウザーのアプリのインスタンスだけのもので、再読み込みするとリセットされます。`setCompact()` は React の再レンダリングを起こしません。リアクティブな UI には、状態、購読、React の Provider を使います。ServiceProvider はサービスを管理し、React の Provider はコンポーネントツリーに Context を提供します。永続的な設定には、Client と Server が状態を共有していると想定するのではなく、API を使ってください。

### ライフサイクルの役割

| 段階 | 適した作業 |
| --- | --- |
| `register()` | インスタンスと遅延生成のファクトリーを同期的に登録する。ネットワークやデータベースの処理はしない |
| `boot()` | 依存関係を確認し、非同期の準備を行う |
| `start()` | 自分が所有する購読、接続、コンシューマー、タイマーを始める |
| `ready()` | すべての Provider が起動したあと、内部の準備を完了する |
| `shutdown()` | 自分が所有するリソースを止め、クリーンアップの完了を待つ |

すべての Provider が 1 つの段階を終えてから、次の段階が始まります。停止は逆の順序で実行されます。Server のルートのファクトリーは `boot()` のあと、`start()` の前に実行されます。サービスは解決できますが、バックグラウンドの処理が始まっていると想定してはいけません。`ready()` は、外部の HTTP の待ち受けが開いていることを意味しません。

クリーンアップは、途中までの起動や、作成されていないサービスにも対応する必要があります。閉じるためだけに遅延生成の値を作らないよう、`resolveIfCreated()` を使います。解放するのは自分が所有するリソースだけにし、アプリの共有のデータベースやロガーは解放しません。この例は外部のリソースを持たないため、空のライフサイクルのメソッドは不要です。

### サービスの登録をテストする

生成された `tests/server/service-provider.test.ts` を置き換えます。

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';
import { NoticeServicesProvider } from '../../server/providers/notice-services.js';
import { noticeServicesServiceToken } from '../../server/tokens.js';

describe('notice service', () => {
  it('registers a lazy singleton and normalizes text', () => {
    const container = new ServiceContainer();
    new NoticeServicesProvider({ container }).register();
    expect(container.resolveIfCreated(noticeServicesServiceToken)).toBeUndefined();
    const service = container.resolve(noticeServicesServiceToken);
    expect(service.preview('  欢迎 👋  ')).toEqual({
      text: '欢迎 👋',
      length: 4,
    });
    expect(container.resolve(noticeServicesServiceToken)).toBe(service);
  });
});
```

```bash
pnpm --filter @nocobase/app-plugin-notice-services format
pnpm --filter @nocobase/app-plugin-notice-services check
```

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install
```

アプリで Server の利用側と Client のページを動かし、アプリの `pnpm build` を実行します。コンテナのテストは組み込みのチェックの代わりにはなりません。Client のテストでは、`renderWithApp()` で実際のプラグインを登録できます。[テストと検証](../plugins/delivery/testing-and-verification.md) を参照してください。

## インターフェースと実装

- [コンテナ](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/container.ts)
- [トークンの識別](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/token.ts)
- [クライアントのサービスの組み込み](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [React のフック](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [データベースのサービスの組み込み](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/index.ts)
- [Repository のポリシー](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
