---
title: クライアントサービスと多言語対応
metaDescription: Client の ServiceProvider と Token でブラウザーサービスを登録して React 購読へつなぎ、10 言語の Client ロケールと useTranslation('<package name>') の明示的名前空間ルールを実践します。
---

プラグインは Client の `ServiceProvider` でアプリスコープのブラウザーサービスを登録でき、`client/locales/` 配下で自身の画面翻訳を管理できます。このページでは、Client サービスの登録、クリーンアップ、React からの購読方法と、プラグイン固有の多言語リソースおよび明示的名前空間ルールを解説します。

React Context による表示設定は [React Context と Provider](context-and-providers.md)、アプリ側の Client サービス設計とサービスコンテナは [クライアントサービス](../../app/client/client-services.md) と [サービスコンテナと ServiceProvider](../../framework/service-container.md)、サーバー側の翻訳は [バックグラウンドジョブとサーバー多言語対応](../server/background-jobs-and-i18n.md) を参照してください。

## Client サービスと ServiceProvider

アプリのライフサイクルに結び付くコンテナ登録、接続、イベントリスナー、タイマー、クリーンアップには Client の `ServiceProvider`（`defineClientPlugin()` の `serviceProviders`）を使います。ページ単位の読み込み状態は React に置き、複数画面で共有する React Context は `reactProviders` に置きます（名前が `SomethingProvider` の React コンポーネントは `reactProviders` であり `serviceProviders` ではありません）。

Client の起動順序は `register all → boot all → finalize render configuration → validate Runtime → start all → ready all` です。起動失敗時や `app.shutdown()` 時は逆順で Provider をクリーンアップします。

HTTP リクエストには常にホストアプリの API クライアント（React では `useApiClient()`、コンテナ管理コードでは `apiClientToken`）を再利用し、別のクライアントを新規作成しないでください。Client 固有の設定は `app.config.get()`、Server からブラウザー向けに公開された値は `app.config.public.get()`（`@nocobase/app-client` の `PublicAppConfig` を拡張して型検査）で取得します。

### サービスと元の Token を定義する

例として、`@nocobase/app-plugin-announcements` に保存通知用のリビジョンサービスを追加します。`client/services/changes.ts` を作成します（パスはプラグインルート基準。`@nocobase/service-provider`、`react`、`@nocobase/app-client` は `peerDependencies` に維持します）。

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementChanges {
  getSnapshot(): number;
  subscribe(listener: () => void): () => void;
  notifySaved(): void;
}

export const announcementChangesToken: ServiceToken<AnnouncementChanges> =
  createServiceToken<AnnouncementChanges>(
    '@nocobase/app-plugin-announcements/changes',
  );

export class DefaultAnnouncementChanges implements AnnouncementChanges {
  private revision: number = 0;
  private readonly listeners: Set<() => void> = new Set();

  public readonly getSnapshot = (): number => this.revision;

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public notifySaved(): void {
    this.revision += 1;
    for (const listener of this.listeners) listener();
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
```

`getSnapshot()` は通知があるまで安定した値を返すため React が変化を正確に検知できます。`dispose()` は所有する Provider のみが呼び出し、公開契約インターフェースには含めません。

### Provider で登録して解放する

`client/providers/announcements.ts` を作成します。

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  announcementChangesToken,
  DefaultAnnouncementChanges,
} from '../services/changes.js';

export class AnnouncementChangesProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/changes';
  private changes: DefaultAnnouncementChanges | undefined;

  public override register(): void {
    this.app.container.singleton(announcementChangesToken, () => {
      this.changes = new DefaultAnnouncementChanges();
      return this.changes;
    });
  }

  public override async shutdown(): Promise<void> {
    this.changes?.dispose();
    this.changes = undefined;
  }
}
```

自身が実際に生成したインスタンスのみを保持する（または `this.app.container.resolveIfCreated(token)` を使う）ことで、`shutdown()` が未使用サービスをクリーンアップ目的で新規生成したり、ホストや別プラグインのリソースを解放したりするのを防ぎます。

`client/providers/index.ts` からコンストラクター配列をそのままエクスポートし（配列内でインスタンス化したり動的インポートで包んだりしない）、`client/plugin.ts` の `defineClientPlugin()` に `serviceProviders` として渡します。

```ts
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { AnnouncementChangesProvider } from './announcements.js';

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AnnouncementChangesProvider,
];

export default serviceProviders;
```

### React から購読して公開契約をエクスポートする

`client/hooks/use-announcement-revision.ts` を作成します。

```ts
import { useService } from '@nocobase/app-client';
import { useSyncExternalStore } from 'react';

import { announcementChangesToken } from '../services/changes.js';

export function useAnnouncementRevision(): number {
  const changes = useService(announcementChangesToken);
  return useSyncExternalStore(
    changes.subscribe,
    changes.getSnapshot,
    changes.getSnapshot,
  );
}
```

`useService()` はシングルトンを解決し、`useSyncExternalStore()` が購読とアンマウント時の解除を担います。`changes.notifySaved()` は認可済みの保存 API が成功したときだけ呼び出し、`finally` やキャンセル時には呼ばないでください。再取得にはキャンセル対応の通常リクエスト処理を使います（[データリクエストとフォーム](../../app/client/data-requests-and-forms.md) を参照）。

`client/index.ts` にプラグインファクトリーの既定エクスポートを残しつつ、Token、契約型、Hook を公開します。

```ts
export { default } from './plugin.js';
export { announcementChangesToken } from './services/changes.js';
export type { AnnouncementChanges } from './services/changes.js';
export { useAnnouncementRevision } from './hooks/use-announcement-revision.js';
```

利用側は `@nocobase/app-plugin-announcements/client` から元の Token または Hook をインポートし、アプリの `client/plugins.ts` でプラグインファクトリーを登録します。Hook をインポートするだけでは ServiceProvider は登録されません。詳細は [マニフェストと公開エントリ](../start/manifest-and-exports.md) を参照してください。

### Client ServiceProvider のライフサイクルと購読をテストする

`tests/client/service-provider.test.tsx` で実登録、複数コンポーネントへの通知、アンマウント時の解除、`app.shutdown()` での解放を検証します。

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import { act, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { useAnnouncementRevision } from '../../client/hooks/use-announcement-revision.js';
import plugin from '../../client/index.js';
import { announcementChangesToken } from '../../client/services/changes.js';

function Revision({ id }: { id: string }): ReactElement {
  return <output data-testid={id}>{useAnnouncementRevision()}</output>;
}

it('shares revisions and releases listeners on shutdown', async () => {
  const view = await renderWithApp(
    <>
      <Revision id='a' />
      <Revision id='b' />
    </>,
    { plugins: [plugin()] },
  );
  const changes = view.app.container.resolve(announcementChangesToken);
  act(() => changes.notifySaved());
  expect(screen.getByTestId('a').textContent).toBe('1');
  expect(screen.getByTestId('b').textContent).toBe('1');

  const listener = vi.fn();
  const stop = changes.subscribe(listener);
  stop();
  act(() => changes.notifySaved());
  expect(listener).not.toHaveBeenCalled();

  changes.subscribe(listener);
  view.unmount();
  await view.app.shutdown();
  changes.notifySaved();
  expect(listener).not.toHaveBeenCalled();
});
```

## Client の多言語対応

プラグインは自身の UI とドメイン文言の翻訳を所有します。アプリが提供する言語一覧と切り替え、永続化はホストアプリと `@nocobase/app-plugin-i18n` が担当します。Client（`client/locales/`）と Server（`server/locales/`）は別モジュールとして分離し、相互インポートしません。

### ロケールリソースを作成して 10 言語を揃える

アプリルートから `--with client.locales` 付きで生成します。

```bash
pnpm create @nocobase/plugin@beta notice-i18n --with client.components --with client.locales
```

既存プラグインへ追加する場合は、`client/locales/` の言語ファイル、遅延ローダーマニフェスト `client/locales/index.ts`、`defineClientPlugin()` の `locales` の 3 点すべてを揃えます。`@nocobase/i18n` は共有の React Context とランタイム状態を持つため `peerDependencies` に宣言します。

`client/locales/en-US.ts` で意味のあるキー名と `{{placeholder}}` 補間を使って構造の基準を定義します。

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  layout: 'Layout: {{mode}}',
  compact: 'Compact',
  comfortable: 'Comfortable',
};

export type NoticeI18NResource = LocaleResource<typeof enUS>;
export default enUS;
```

ほかのすべての言語は完全なリソース型で型付けし（`PartialLocaleResource` は禁止）、キーを追加した時点で未翻訳の言語が型チェックで検出されるようにします。

```ts
// client/locales/zh-CN.ts
import type { NoticeI18NResource } from './en-US.js';

const zhCN: NoticeI18NResource = {
  layout: '布局：{{mode}}',
  compact: '紧凑',
  comfortable: '舒适',
};

export default zhCN;
```

NocoBase 3 のプラグインは、特定アプリが一部の言語しか公開していなくても、`client/locales/` と `server/locales/` の両方で対応する 10 種類の BCP 47 言語すべてを同梱します。

| ロケールキー | 言語 | `layout` の例 | `compact` | `comfortable` |
| --- | --- | --- | --- | --- |
| `en-US` | 英語 | `Layout: {{mode}}` | `Compact` | `Comfortable` |
| `zh-CN` | 簡体字中国語 | `布局：{{mode}}` | `紧凑` | `舒适` |
| `zh-TW` | 繁体字中国語（台湾） | `版面配置：{{mode}}` | `緊湊` | `舒適` |
| `ja-JP` | 日本語 | `レイアウト：{{mode}}` | `コンパクト` | `ゆったり` |
| `es-ES` | スペイン語（スペイン） | `Diseño: {{mode}}` | `Compacto` | `Cómodo` |
| `pt-BR` | ポルトガル語（ブラジル） | `Layout: {{mode}}` | `Compacto` | `Confortável` |
| `fr-FR` | フランス語 | `Disposition : {{mode}}` | `Compacte` | `Confortable` |
| `de-DE` | ドイツ語 | `Layout: {{mode}}` | `Kompakt` | `Komfortabel` |
| `vi-VN` | ベトナム語 | `Bố cục: {{mode}}` | `Gọn` | `Thoải mái` |
| `id-ID` | インドネシア語 | `Tata letak: {{mode}}` | `Ringkas` | `Nyaman` |

`client/locales/index.ts` では各言語を動的インポートで遅延読み込みします（起動時に全言語を一括インポートしないでください）。

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'zh-TW': () => import('./zh-TW.js'),
  'ja-JP': () => import('./ja-JP.js'),
  'es-ES': () => import('./es-ES.js'),
  'pt-BR': () => import('./pt-BR.js'),
  'fr-FR': () => import('./fr-FR.js'),
  'de-DE': () => import('./de-DE.js'),
  'vi-VN': () => import('./vi-VN.js'),
  'id-ID': () => import('./id-ID.js'),
};

export default locales;
```

BCP 47 の正確なタグ（`zh_TW` や `zh-Hant` ではなく `zh-TW`）を使い、`{{placeholders}}` や製品名は変えずに値だけ翻訳します。`date-fns` や `react-day-picker` を使う場合も 10 言語すべて（`enUS`、`zhCN`、`zhTW`、`ja`、`es`、`ptBR`、`fr`、`de`、`vi`、`id`）を対応付けます。プラグインが依存して文言を借りるライブラリー（`@nocobase/i18n` など）にも同じ 10 言語完備ルールが適用されます。

### プラグイン名前空間ルール（`useTranslation('<package name>')`）

プラグインの翻訳名前空間は常に `package.json#name` と完全一致させ、Client と Server のプラグイン宣言の `packageName` と揃えます。短縮名を作ったりアプリのパッケージ名を借りたりしないでください。翻訳はプラグイン名前空間から探され、アプリ名前空間、`@nocobase/i18n` 基本リソースの順へフォールバックします。

`react-i18next` を直接契約にせず常に `@nocobase/i18n/client` を使い、描画位置に応じて明示的名前空間ルールを適用します。

- **公開コンポーネントや公開 Hook**：アプリや別プラグインから描画されるため、名前空間がファイル所有者ではなく React の描画ツリーに従います。必ず `useTranslation('<package name>')`（または `withNamespace(NS, Component)`）でプラグイン名前空間を明示してください。
- **イジェクト可能なページ（`nocobase.ejectable.client`）**：`nocobase plugin eject` でアプリの `client/overrides/` にコピーされるとプラグイン既定のルート名前空間を継承できなくなります。自身で文言を描画するページは必ず `useTranslation('<package name>')` を明示し、コンポーネント組み立てやリダイレクトのみのページでは `useTranslation` を省きます。詳細は [イジェクト可能なページと API ルート](../delivery/ejectable-units.md) を参照してください。
- **プラグイン内部の非イジェクトルートや React Provider 配下**：ルート宣言からプラグイン名前空間が自動継承されますが、パッケージ名定数を明示して渡しても安全です。

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

const NOTICE_NS = '@nocobase/app-plugin-notice-i18n';

export function NoticeLabel(): ReactElement {
  const { t } = useTranslation(NOTICE_NS);
  return <p>{t('layout', { mode: t('comfortable') })}</p>;
}
```

名前空間の指定は参照先の選択であり、リソースの登録は行いません。ホストアプリが `client/plugins.ts` で Client ファクトリーを登録する必要があります。Client プラグインエントリを持たないコンポーネント専用パッケージでは、ラベルを Props で受け取るか、ロケール専用の Client ファクトリーを提供して登録してもらいます。

### アプリ側での製品文言の上書き

アプリはプラグインのソースを編集せずに、自身のロケールファイルで `overrides` を定義して文言を上書きできます。

```ts
// my-app/client/locales/zh-CN.ts
export default {
  overrides: {
    '@nocobase/app-plugin-notice-i18n': {
      comfortable: '宽松',
    },
  },
};
```

`overrides` はアプリ固有の表現調整に使い、一般的な翻訳漏れはプラグイン自身のソースで補います。

### Client の翻訳と言語切り替えを検証する

`@nocobase/i18n/client` をモックせず、`@nocobase/i18n/testing` の実ランタイムでテストします。テストランタイムは厳格モードで動作し、フォールバック連鎖にキーが存在しなければ `defaultValue` があっても例外を投げます。

公開コンポーネントやイジェクト対象ページのテストでは `TestI18nProvider` の `namespace` を意図的に省略し、コンポーネント自身がパッケージ名前空間を明示バインドしていることを証明します。

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { NoticeLabel } from '../../client/components/plugin-component.js';
import plugin from '../../client/index.js';
import locales from '../../client/locales/index.js';

it.each([
  ['en-US', 'Layout: Comfortable'],
  ['zh-CN', '布局：舒适'],
])('renders the plugin namespace in %s', async (locale, text) => {
  await renderWithApp(<NoticeLabel />, { plugins: [plugin()], locale });
  expect(screen.getByText(text)).toBeInTheDocument();
});

it('updates a mounted component when the language changes', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-notice-i18n': locales },
  });
  render(
    <TestI18nProvider runtime={runtime}>
      <NoticeLabel />
    </TestI18nProvider>,
  );
  expect(screen.getByText('Layout: Comfortable')).toBeInTheDocument();
  await act(async () => {
    await runtime.changeLanguage('zh-CN');
  });
  expect(screen.getByText('布局：舒适')).toBeInTheDocument();
});
```

チェックを実行し、プラグインを登録して動作中のアプリで言語切り替えを確認します。

```bash
pnpm --filter @nocobase/app-plugin-notice-i18n format
pnpm --filter @nocobase/app-plugin-notice-i18n check
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install
pnpm build
```

独立アプリではプラグインの型チェックと動作テストを使用します（`pnpm i18n:check` は NocoBase ソースリポジトリ固有のスクリプトです）。ビルド後の `dist/` で言語モジュールが遅延チャンクのまま保たれていることも確認してください。
