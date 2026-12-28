---
title: 旧版ポータルの移行
metaDescription: アプリを既定のレイアウトに戻し、既存ポータルを package.json、クライアントで宣言するルート、PortalLayout に移行します。
deprecated: true
---

## 移行が必要なポータルを確認する

旧版ではアプリのレイアウトとルートがポータル用のシェルで置き換えられていました。各ポータルは `portal.ts` に情報を記述し、絶対パスのルートを使い、アプリのシェルでレイアウトを描画していました。移行期の版では `portal-routes.ts` をクライアントとサーバーで共有していました。現行版ではプラグインの独立したレイアウトを使い、ページは `client/routes.ts` に一度だけ宣言します。アプリ側で行うのはプラグインの登録だけです。

次のいずれかに当てはまる場合は移行が必要です。

- アプリに `client/layouts/portal-shell.tsx` がある、またはマイポータルがまだワークベンチ（`/workbench`）と表示される。
- ポータルパッケージに `portal.ts` がある。
- `client/routes.ts` に `/portals/<portal>/…` のような絶対パスがある。
- パッケージに `portal-routes.ts` がある、`definePortalRoutes` に `components` を渡している、またはサーバーでの登録時に `routeManifest` を渡している。

変更をコミットまたは退避して作業ツリーをクリーンにし、データベースをバックアップしてください。移行後も既存データは保持されます。

## アプリを既定のレイアウトに戻す

まずアプリ側を更新します。[既存アプリを最新の Enterprise に更新](enable-in-existing-app.md)すると、マルチポータルが置き換えたファイルも復元されます。更新済みならこの節は省略できます。Enterprise 更新時には、新しいリリースの `node scripts/app-capability.mjs multi-portal --app . --from <previous-enterprise>` を個別に実行する方法もあります。他の機能の変更と合わせて同じファイルが復元されます。アプリの README の「Upgrade an application to a newer Enterprise version」を参照してください。

マルチポータルプラグインだけを更新した場合は、付属の復元コマンドを使います。アプリのルートで変更内容をプレビューしてから適用します。

```bash
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs --apply
pnpm install
```

コマンドはアプリの `presets/` を基に生成時の内容を特定し、完全に一致するファイルだけを復元します。

- 翻訳 1 件や `README.MD`、`AGENTS.md` の 1 段落でも編集されていれば競合です。コマンドは対象と `presets/content/` 内の元ファイルのパスを表示し、何も書き込みません。編集内容を退避し、元の内容に戻して再実行してから、自分の変更を適用し直してください。
- 対象ファイル自体がシンボリックリンクの場合や、リンクされたディレクトリ内にある場合も競合として扱われます。
- `presets/` がない場合は、`--from <unpacked-enterprise-release>` でアプリの生成に使った Enterprise リリースの展開先を指定します。
- マルチアプリも有効な場合、そのルートと開発ガイドは保持されます。

復元後も `client/plugins.ts` と `server/plugins.ts` の登録を残し、アプリのチェックを実行します。

## ポータルコードを移行する

アプリ内の各ポータルで次の 4 つの手順を実行します。

### ポータル情報を package.json に移す

`portal.ts` の情報をポータルパッケージの `package.json` に移します。

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": { "en-US": "Inventory", "zh-CN": "库存" },
    "description": { "en-US": "Manage materials and stock", "zh-CN": "管理物料和库存" },
    "portal": { "key": "inventory", "icon": "Warehouse", "tone": 1 }
  }
}
```

- `nocobase.portal.locales` の名前と説明を `nocobase.title` と `nocobase.description` に移します。
- 旧 URL の末尾が既定値（パッケージ名から `@nocobase/app-portal-` を除いた部分）と異なる場合は、その値を `nocobase.portal.key` に指定し、既存の URL を維持します。
- `icon` と `tone` をコピーし、古い言語項目、`schemaVersion`、`modules` を削除します。

`portal.ts` の参照を更新します。サーバーでは `portalFromPackage(manifest)`、ページでは `usePortal()` を使います。`portal.ts`、`package.json` の `./portal` エクスポート、TypeScript 設定の個別参照を削除します。

実行済みの seed は変更しません。`portal.ts` をインポートする実行済み seed がある場合は、元のパスに互換ファイルを残します。新しい seed はマニフェストを直接読みます。

### definePortalRoutes に移行する

1. `client/routes.ts` で `definePortalRoutes({ manifest, layout, routes })` を使います。`/portals/<portal>` を除いて相対パスにし、各ページに `componentLoader`、メニューに表示するページには `navigation` も指定します。[ページルートを定義する](develop.md#ページルートを定義する)を参照してください。
2. `portal-routes.ts` があれば各ルートを `routes` に移します。`components` でページ名に対応させていたローダーを各ルートの `componentLoader` に移し、`portal-routes.ts` を削除します。
3. サーバーでの登録は `register({ ...portalFromPackage(manifest), defaultInstalled: false })` のみにします。`routeManifest`、`modules`、`definePortalRouteManifest`、`@nocobase/app-plugin-multi-portal/shared/routes` のインポートを削除します。
4. ページコンポーネントから外側の `<Layout>` を外し、ページの内容だけを描画します。

既存ロールの権限を引き継ぐため、ルートの `name` または `group` の権限キーを維持します。

- 以前 `module: 'reports'` を使っていたページや、名前と権限キーが異なるページでは、`group: 'reports'` のように以前のキーを `group` に指定します。
- 個別に許可する子ページには `access: 'own'` を付けます。
- 独自に設定していた `authz` は維持します。

### PortalLayout に移行する

`client/layout.tsx` で `@nocobase/app-plugin-multi-portal/client/layout` の `PortalLayout` を使います。

```tsx
<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />} />
```

メニューはルートの `navigation` から生成されるため、以前のメニュー配列は削除できます。複数ページで共通のラッパーはレイアウトに移します。言語ファイルにはページの文言だけを残し、ロゴにポータル名を表示するには `usePortalText()` を使います。その他のプロパティは[ナビゲーションとレイアウト](develop.md#ナビゲーションとレイアウト)を参照してください。

### リンクと API を更新する

- `/workbench` へのリンクを `/portals` に変更します。
- `GET /api/portalCenter/workbench` の呼び出しを `GET /api/portalCenter/myPortals` に変更します。
- `myPortals` はインストール済みでメンバーにアクセス権があるポータルを返します。`href`、`landing`、`modules` は含まれません。メンバー向けリンクには `useMyPortals()` が返す、その人が開ける `href` を使います。
- `requireModule` を使っていた API は `requirePortalAccess` と業務操作の権限チェックに移行します。ページ権限だけで保護していた操作は、対象のロールと API キーに対応する業務操作を許可してから、API でその権限を確認します。
- 既存の業務 API は元の URL のまま `requirePortalAccess` で確認できます。新しい API は[ポータル API を定義する](develop.md#ポータル-api-を定義する)に従って `definePortalApiRoutes` で `/api/portals/<key>` 配下に追加します。既存 API を移す場合は呼び出し元の URL も更新してください。

## ロールの権限と動作を確認する

プラグイン更新時に `202611250001_portal_access_grants` が実行され、既存のページ権限を持つロールと API キーにポータルへのアクセス権が追加されます。従来のポータル全体への許可は維持され、キーの権限は所有者の範囲内です。**ロールと権限 → マルチポータル**で各ロールを確認します。

- アクセスのスイッチと許可件数を移行前の設定と照合します。**x/y 件を許可**の分子は、上位ページの権限も考慮して少なくとも 1 ページを開ける権限項目数です。親が未許可の場合、個別に許可した子はチェックされたままですが、件数に含まれません。
- 新しいページが意図せず許可されていないか確認します。

続いて各ポータルを確認します。

- マイポータルと切り替えメニューから入れること、ナビゲーション、ヘッダーボタン、アカウントメニューが表示されることを確認します。
- 旧 URL `/workbench` はマイポータルに転送され、ポータル自体は従来の URL で開けます。
- 管理者、許可されたメンバー、権限のないメンバーでページと業務 API を確認し、移行前と比較します。
- ポータルへのアクセスだけが許可され、開けるページがないメンバーは、ポータルに入れず、マイポータルにも表示されません。

最後にポータルとアプリのチェックを実行します。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build
```
