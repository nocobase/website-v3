---
title: Git platform integrations
metaDescription: Connect GitHub, GitLab, Gitee, and Gitea to Studio, and configure repository access, webhooks, SSH keys, Git credential precedence, and personal account authorization.
---

Connecting a Git platform lets Studio automatically create and clone repositories, push development branches, open pull or merge requests, and sync CI check results. Team connections are managed under **Settings › Integrations › Git**, which is organized into two tabs: **Connections** and **SSH keys**.

![Manage team Git platform connections](https://static-docs.nocobase.com/studio-en-git-20261111-normal-2x.webp)

## Supported platforms

Studio integrates with four Git platforms. Each platform's authentication method, transport protocol, and required runner CLI are listed below:

| Platform | Supported instances | Team connection method | Transport | Runner CLI |
| --- | --- | --- | --- | --- |
| GitHub | github.com, GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com, self-hosted GitLab 14.1+ | Group access token or personal access token | HTTPS / SSH | `glab` |
| Gitee | gitee.com | Personal access token | HTTPS / SSH | `gitee` |
| Gitea | Self-hosted Gitea | Personal access token (optional OAuth2) | HTTPS / SSH | `gt` |

If your self-hosted GitHub Enterprise Server or GitLab instance uses a non-default REST API path, override it per hostname under `studio.git.apiBaseUrls` in `config.yml`. See the [Configuration reference](../reference/config.md). For installing and verifying coding tools and platform CLIs on runners, see [Runtimes](runtimes.md).

After saving a connection, open **Settings › Repository** in your project and select a repository to link it. For connecting an existing codebase, see [Project settings](../project/settings.md). When multiple groups share the same Git server, expand the repository list on each connection card to verify which connection a project uses.

## Connect GitHub

GitHub and GitHub Enterprise Server connect through a GitHub App. You can create one in a single flow or enter credentials for an existing App manually.

1. Open **Settings › Integrations › Git**, click **Add connection**, and select **GitHub**.
2. Choose the App owner: **My account** or **Organization** (for an organization, enter its login name from `github.com/<login>`).
3. Choose whether to enable webhooks based on network reachability: enable them if GitHub can reach Studio directly over HTTPS; disable them for local trials or private networks so Studio polls every minute instead.
4. Click **Create on GitHub**, name the App on GitHub, and confirm creation.
5. Install the App on the target account or organization, choose repository access, and return to Studio.

![Connect a GitHub organization and toggle webhooks as needed](https://static-docs.nocobase.com/studio-en-github-connection-20261111-normal-2x.webp)

| Repository access | When to use |
| --- | --- |
| All repositories | You want Studio to create new repositories automatically and cover future repositories |
| Only select repositories | You only want to connect specific existing repositories |

If you already have a GitHub App, click **Already have a GitHub App? Enter manually** to enter its credentials. To connect additional accounts or organizations that install the same App, use **Add installation**. If a newly created repository does not appear in Studio, check the App's installation target and repository access scope.

## Connect GitLab, Gitee, and Gitea

### GitLab

A group access token is recommended (requires the **Owner** role in the group; on GitLab.com, group tokens require Premium or Ultimate). On GitLab 14.1 and later, you can also use a personal access token belonging to a group member with access to the target repositories.

1. In the target GitLab group, go to **Settings › Access tokens**, create a new token, and select the `api` scope.
2. Choose the role you need: **Developer** allows pushing branches, opening merge requests, and reading pipelines; **Maintainer** is required if Studio should automatically create repository webhooks.
3. Add a GitLab connection in Studio with the host URL, group path, and token.

Using `https://git.example.com/gitlab/inventory-team/warehouse.git` as an example:

| Studio field | Example value |
| --- | --- |
| Host | `https://git.example.com/gitlab` (keep the GitLab subpath if deployed under one) |
| Group | `inventory-team`, the group's URL path; for subgroups, enter the full path such as `inventory-team/apps` |
| Connection name | A clear label for your team, such as `Inventory team` |

![Enter the GitLab host URL and full group path](https://static-docs.nocobase.com/studio-en-gitlab-20261119-49dfcbb2d9.webp)

After saving, check the group name and token expiration date on the connection card, then link the repository from your project settings.

### Gitee

On `gitee.com`, create a personal access token using an account with access to the target repositories, granting the `user_info`, `projects`, `pull_requests`, and `hook` scopes, then add a Gitee connection in Studio. Only `gitee.com` is currently supported, and pull requests use squash merging.

### Gitea

When adding a Gitea connection in Studio, enter the instance URL (including any deployment subpath, without `/api/v1`) and a dedicated account's personal access token.

- The token must include the `write:user`, `write:organization`, `write:repository`, and `write:issue` scopes.
- The account must have access to the target repositories; automatic webhook creation also requires repository administrator access.
- Squash merging must be enabled on the target repositories.

If you want members to authorize their Gitea accounts via browser OAuth2, create an OAuth2 application in Gitea and enter the callback URL shown in Studio along with the client ID and client secret.

## Webhook configuration

When your Git platform can reach Studio over HTTPS, enable webhooks to receive real-time updates for pull/merge requests, tag pushes, and CI check results. If Studio runs on a private network or local machine that the Git platform cannot call back, disable webhooks on that connection so Studio polls for updates every minute instead.

Each connection card displays connectivity status, accessible repository count, and webhook status. Rotate platform access tokens before they expire to avoid interrupting pipeline sync, version detection, or task checkouts.

## SSH key management

GitLab, Gitee, and Gitea connections support switching the clone method to **SSH** so runners pull and push code over SSH. Pull/merge requests and CI check status continue to use the platform API credentials.

1. Under **Settings › Integrations › Git**, create or edit a connection and set the clone method to **SSH**.
2. Select an existing key, or switch to the **SSH keys** tab, click **New key**, and enter a name.
3. Copy the generated public key and add it to a bot account on the Git platform that has read/write access to the target repositories.
4. Saving a new connection runs an SSH test automatically. When editing an existing connection, click **Test SSH connection**, wait for it to pass, and save. Linked projects keep their repository associations.

![Create a shared key in the SSH keys tab under Git settings](https://static-docs.nocobase.com/studio-en-ssh-20261126-1bb7b5be4e.webp)

If a connection card shows **SSH test pending**, verify the repository permissions of the account holding the public key and check the repository's SSH URL, then click **Test SSH connection** again.

<span id="git-credential-order"></span>

## Git credential order

When an Agent runs Git operations (or invokes platform CLIs such as `gh`, `glab`, `gt`, or `gitee`) in a task or **My Sessions**, Studio resolves credentials in this order:

| Scenario | Credential order | Details |
| --- | --- | --- |
| Repositories connected in Studio (tasks, or sessions with a project selected) | **1. Personal Git authorization → 2. Team / organization Git connection** | Uses the task owner's or session starter's personal authorization under **Account settings › Git** first; falls back to the team connection under **Settings › Integrations › Git** when unlinked. Never uses the runner host's local Git login. |
| Repositories not connected in Studio (sessions without a project, or external repositories without a connection) | **Existing Git credentials on the runner host** | Studio does not inject credentials for these repositories, so Git and platform CLIs use whatever credentials are already configured on the runner machine. |

For repositories connected in Studio, if a linked personal Git authorization is expired, revoked, or lacks write permission on a write operation, the run fails directly with an error instead of silently falling back to the team connection or the runner host's credentials.

## Personal account authorization

By default, when a member has not linked a personal Git account in their account settings, Agent tasks they start push code and open PRs or MRs using the team connection's identity.

To let members commit and open PRs or MRs under their own Git accounts, enable personal authorization on the corresponding team connection:

- **Allow personal tokens**: When enabled, members can paste a personal access token under **Account settings › Git** so Studio operates on repositories as that member. When disabled, personal token authorization is blocked.
- **OAuth / device code authorization**: Once a GitHub App has a Client ID and Client secret configured (or Device Flow enabled on the App), or a Gitea connection has an OAuth2 application configured, members can authorize their personal accounts via browser sign-in or device verification code.

Linked personal accounts still need write access to the target repository. Accounts with read-only access cannot push branches or create PRs or MRs.
