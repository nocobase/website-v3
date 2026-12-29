---
title: Quick start
metaDescription: Create a multi-portal application, generate and install your first portal, and open it from My portals.
deprecated: true
---

Create a multi-portal application and add an inventory portal. Once installed, you can open it from **My portals**. It has its own logo, sidebar and home page, ready for you to build on.

## Prepare your environment and registry access

You need Node.js 24 or later, pnpm 11 and an account with access to the Enterprise packages. The commands below run in Bash and similar POSIX shells. On Windows, you can use WSL.

Multi-portal is an Enterprise capability. Its application template, plugin and portal generator come from the commercial registry. [Configure the commercial package registry](../../developing-apps/overview.md#configure-the-commercial-package-registry), then check that your account can read the Enterprise template version.

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

If you use an agent, configure access on the machine and under the account that runs its commands. A remote agent does not inherit your local npm settings. Keep the read token out of the conversation.

## Create a multi-portal application

Choose either method below.

### Create the application with an agent

Install the `nocobase-create-app` Skill globally and select your agent when prompted.

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

Start a new agent session in the parent directory where you want to create the project. The new session loads the Skill. Ask:

```prompt
Create a NocoBase 3 multi-portal app for local development in a directory called my-portals.
Check with me about the database and how I’ll access the app. Once it’s running, give me the URL and the account details for the first sign-in.
```

The agent checks registry access, creates the project from the multi-portal template, installs dependencies, configures the application and starts it. Sign in with the URL and account it provides and look for **My portals** and **System settings → Portal management**.

### Create the application manually

Run the following in the project's parent directory. `my-portals` must be a new or empty directory.

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 \
NOCOBASE_REGISTRY=https://pkg-v3.nocobase.com/ \
npm_config_registry=https://registry.npmjs.org \
pnpm create @nocobase/app@beta my-portals \
  --template=multi-portal --template-tag=beta
cd my-portals
```

`--template=multi-portal` creates an Enterprise application with multi-portal enabled. The generator writes the source, installs dependencies and synchronizes their development Skills. `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` allows this command to install recently published beta packages. If you use a public registry mirror, substitute its URL for the public npm registry above.

Initialize the configuration, select your database and enter its connection settings when prompted.

```bash
pnpm nocobase config init
pnpm nocobase config check
```

For non-interactive setup, pass `--dialect` explicitly. See [Create an application with different databases](../../developing-apps/database-configuration.md) for database-specific settings. For access over a LAN, a domain or a proxy, first set the browser's actual origin with `pnpm nocobase config set 'app.publicOrigin=http://<LAN_IP>:<PORT>'`. Omit paths such as `/main`.

Start the application.

```bash
pnpm dev
```

Open the `Local:` URL printed in the terminal and sign in as the initial administrator. If you kept the default `users.initialAdmin` settings, use `nocobase` and `admin123`. Change the password after signing in.

Open **My portals** and **System settings → Portal management**. Both lists are empty in a new application.

## Generate your first portal

Choose one of the following methods and run it from the application root. Generate the portal only once.

To use an agent, open your development agent in the application root and ask:

```prompt
Add an inventory portal to this app. Call it Inventory in English and 库存 in Chinese.
Use a warehouse icon and the description “Manage materials and stock”. For now, I only need a home page I can open.
```

To use the command line, run:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存' \
  --description 'en-US=Manage materials and stock' \
  --description 'zh-CN=管理物料和库存' \
  --icon Warehouse
```

The generator creates `packages/app-portal-inventory/`, installs dependencies and registers the portal on both the client and server. Edit the package's `package.json` to change its name, description or icon. Generation leaves the server and database untouched and creates no business tables. The generated home page calls the included example endpoint, `GET /api/portals/inventory/examples`.

The portal path is `/portals/inventory`. Append `--dry-run --json` to preview the result without writing files. For other options, run `pnpm create @nocobase/portal@beta --help`.

If dependency installation fails, keep the generated source and follow the recovery instructions in the command output. Do not rerun the generator in the existing directory.

## Install and open the portal

Restart the application to load the newly registered portal.

```bash
pnpm dev
```

New portals start uninstalled. As an administrator, open **System settings → Portal management**, find **Inventory** and select **… → Install** on its row. Installation runs the portal’s database tasks and starts the portal. When the status changes to **Installed**, select **Open** from the same menu.

You can also open **My portals** and select the **Inventory** card.

The portal has its own interface:

- The portal displays its own logo. Use the switcher to open another portal or return to My portals.
- The menu on the left contains just **Overview** for now.
- The header shares the application's action buttons, with the account menu on the far right.

Refresh the page to confirm the portal still opens. The former `/workbench` address automatically redirects to My portals.

## Next steps

- [Develop portals](develop.md) to add pages and navigation, customize the layout, and define and call portal APIs.
- [Configure portal permissions](access.md) to give other members access.
- [Manage portals](manage.md) to uninstall, retry an operation or upgrade with the application.
