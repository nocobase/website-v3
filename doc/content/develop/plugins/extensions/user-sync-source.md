---
title: Develop a user sync source (experimental)
metaDescription: "Write a user sync source plugin for NocoBase 3 that brings users and departments from HR and other external systems into System settings › User sync: run the HR example, declare a source type and its settings, return complete data, handle errors and test."
---

A source plugin connects an external system, such as an HR system or a company directory, to [User sync](../../../manual/foundation/user-sync.md). The plugin only connects to the external system and returns users and departments. `@nocobase/app-plugin-user-sync` takes care of the settings page, account matching, review, preview, writing and history.

> [!WARNING] Experimental interface
> The source interface may still change until more platforms are connected. Pin the version you tested, and read the changelog of `@nocobase/app-plugin-user-sync` before upgrading it.

## Run the HR example

The [HR example](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr) is a complete, minimal sync source with its own simulated HR API. It is example code in the source of the user sync plugin and not part of the published npm package, so run it in the NocoBase source repository.

1. Install the dependencies in the repository root, go to the default template and create its configuration. This example uses SQLite:

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Register the user sync plugin and copy the example into the application:

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Add the example in `server/app.ts`, then start the application with `pnpm dev`:

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // In createApp():
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Sign in as an administrator, open **System settings › User sync**, click **Add source** and choose the source type **HR system**.
5. For **API URL**, enter the `Local:` address shown at startup followed by `/api/userSyncExample`, such as `http://127.0.0.1:13000/main/api/userSyncExample`. For **API key**, enter `demo-hr-key`.
6. Click **Test connection**, then **Save and start sync**, and click **Confirm and write** in the preview.

![Add an HR system source: enter the API URL and key, and the connection test succeeds (the screenshot shows the Chinese interface)](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**Done when**: in an empty application, the preview shows 4 departments and 7 users to create. After writing, sync again and the page shows "Everything is up to date".

The example data includes employees without an email, with a shared email, with an invalid username, and who have left. Compare them with the notes in the preview to see how each case is handled. The steps above change the `package.json` of the template, the plugin registration files, `server/app.ts` and the lockfile. Restore them and delete `server/hr-example` before you commit code.

## Create a source plugin

First create a plugin as described in [Write your first plugin](../start/first-plugin.md). Add `@nocobase/app-plugin-user-sync` to `peerDependencies`, and register both the user sync plugin and your plugin in the application.

A source plugin usually needs only two server files: the source type and the Provider that registers it.

### Declare the source type

The following code converts the data of an HR API to the format User sync needs:

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // the package name of the plugin
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` may contain only lowercase letters, digits and hyphens, must start with a letter, and has at most 64 characters. Do not change it once a source uses it, or those sources show "The sync source plugin is not enabled".
- Put the translations for `text()` in the **server** locale files of the plugin. See [Internationalization extensions](i18n.md).
- `test()` is used by **Test connection**. Throw a `UserSyncSourceError` when it fails.

### Register the source

Register it in `boot()` of a server Provider and remove it in `shutdown()`:

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Add `HrSyncProvider` to `serviceProviders` of `defineServerPlugin()`. See [Server extensions](server.md). After a restart, "HR system" appears among the source types in **Add source**.

## Settings

The settings form is generated from the field declarations. `connectionFields` describe how to connect, and `optionFields` what to sync. Provide at least one of `connectionFields` and `authenticator`.

User sync stores each source in `userSyncSources` and encrypts `connection` and `options` together. Disabling the source plugin keeps these settings. Do not register a configuration section for them.

### Connection settings and secrets

- Mark every password, token and key with `secret: true`. It is encrypted when saved and never returned to the page. `test()` and `read()` receive the decrypted value.
- Store a server address as one full URL including the protocol, such as `https://hr.example.com/api`. Do not split it into host and port, and check it in `validate`. User sync uses the URL to tell whether the server changed, and then asks for all secrets again. With an address it cannot recognize, saved secrets could be sent to another server.
- List the connection fields that determine the external ID in `identityFields`. They can no longer be changed after data has been written.

### Sync options

`optionFields` are for settings such as the sync scope and filters. Read them from `context.options` in `read()`:

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` can be `'users'` or `'departments'`. The field is neither shown nor checked when that content is not synced. `defaultOptions()` provides the default values. It runs while the form is being filled in and must not connect to the external system.

If the external system may exceed the limit of 10,000 users and 2,500 departments per sync, provide an option that narrows the scope, so administrators can split it into several sources.

### Link an authenticator

Provide `authenticator` only if users also sign in through this system:

- `type`: the authenticator type, such as `ldap`.
- `toConnection(entry)`: converts the authenticator settings to connection settings. Throw `CONFIG_INVALID` when a required setting is missing. It runs while the form is being filled in and must not connect to the external system.
- `accountPolicy(entry)`: optional. Returns whether to update the name and email, and the permission sets of new accounts.

The user `id` returned by a sync must be exactly the external account ID saved at sign-in. Generate both with the same code, or synced users get another account when they sign in. For a complete implementation, see the [LDAP source](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync).

### Custom connection form

If the generated form is not enough, register your own in `boot()` of a client Provider and remove it in `shutdown()`:

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

The component is the default export and receives `UserSyncConnectionFormProps`:

| Property | Purpose |
| --- | --- |
| `value`, `onChange`, `disabled` | Current value, change callback and disabled state |
| `fields` | The translated `connectionFields` |
| `savedSecrets` | Fields with a saved secret. Their value is empty, and leaving it empty keeps the secret |
| `problems` | The error of each field. The form has to show it next to the field and set `aria-invalid` |
| `lockedFields` | Fields that can no longer be changed, with the reason |

## Return data

`read()` either returns all data or throws an error. If the API is paginated, read every page before returning, and pass `signal` to every request. If you return only part of the data, everyone else is wrongly reported as "Not found in the source".

Return `users` only when `includeUsers` is true, and `departments` only when `includeDepartments` is true. If the data breaks the rules below, the whole sync stops with `INVALID_DATA`.

### Users

| Field | Requirements |
| --- | --- |
| `id` | Required. A unique ID that never changes in the external system, at most 320 characters. Do not use a name, email or account name |
| `username`, `email`, `name` | Leave out what does not exist. Do not use the username in place of an empty name, because the name affects whether an existing account is linked automatically |
| `disabled` | Return `true` for people who left or are disabled. Do not simply leave them out |
| `departments` | Required when departments are synced. Return an empty array when there are none. Every `id` must be among the departments of this sync |
| `primaryDepartmentId` | Required when the user has departments, and must be one of `departments` |
| `path` | Optional, only for troubleshooting |

`isLeader` in `departments` is not used at present. Department heads are still set in the department management of the application.

### Departments

| Field | Requirements |
| --- | --- |
| `id` | Required, with the same rules as for users |
| `name` | Return the original name. `/` is converted to `／`. A department whose name exceeds 100 characters or repeats at the same level is listed as an error, and neither it nor the departments below it are written |
| `parentId` | `null` for top-level departments. Others point to a department returned in the same sync, without forming a loop |
| `path` | Optional, only for troubleshooting |

### Entries that could not be read

If single entries cannot be read, put them in `issues` and return the rest as usual:

```ts
issues: [{ item: 'R&D / Wang Fang', code: 'UNREADABLE' }];
```

Use `MISSING_ID` when the external ID is missing and `UNREADABLE` otherwise. The preview lists these entries, and that sync does not report any user or department as "Not found in the source".

## Handle errors

Throw `UserSyncSourceError(code, text)` when connecting or reading fails. `text` is shown to the administrator as it is, with at most 500 characters. Say what to check, and never include secrets or the raw response. Without it, the default message of the code is shown.

| Code | When to use it |
| --- | --- |
| `CONFIG_INVALID` | The settings are incomplete or unusable |
| `UNREACHABLE` | The connection fails, or the external system returns an error |
| `ACCESS_DENIED` | The credentials are wrong or lack permission |
| `INCOMPLETE` | Reading was interrupted, timed out or reached a limit |
| `INVALID_DATA` | The format is wrong, or the data breaks the rules |

Other exceptions go to the server log, and the administrator only sees "The connection failed. See the service log."

## Test and verify

Automated tests can start a local HTTP server in place of the external system. See the [tests of the HR example](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts). Cover at least:

- a correct and a wrong key, an unreachable server and a wrong response format;
- syncing users only and departments only;
- reading all pages, and throwing an error when reading fails halfway;
- stopping requests after `signal` is aborted.

Then check in the application:

1. A wrong key shows your message, and the right key shows "Connection succeeded".
2. When you reopen a saved source, the secret is empty and marked as set. After you change the address to another server, both saving and testing ask for the secret again.
3. Users, departments and primary departments in the preview match the external system, and nothing is written before you confirm.
4. Syncing again right after writing shows "Everything is up to date".
5. After you change a name or move a department in the external system, the next sync updates the original account and department instead of creating duplicates.
