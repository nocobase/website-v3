---
title: Portal access and isolation
metaDescription: Grant roles access to portals and pages, declare page permissions, and protect business APIs and scoped API keys.
---

Portals share the application's sign-in and roles. Administrators grant portal and page access to roles. Developers declare page permissions in code and enforce business permissions on the server.

## Two levels of access

Members need both levels of access to open a page:

1. **Portal access** controls entry. When disabled, the portal disappears from My portals and the switcher, and its direct URL denies access.
2. **Page access** controls which pages a member can open. Navigation shows only permitted pages. A direct link to a restricted page shows an access-denied message.

My portals and the switcher list installed portals for which the member has portal access and can open at least one page. Enabling portal access alone leaves the portal inaccessible. Selecting a card takes the member to an entry they can open.

Page permissions control the interface. APIs that read or write data must also check business actions and data scope. See [Protect business APIs](#protect-business-apis).

Installing and uninstalling require separate management permissions. See [Manage portals](manage-and-migrate.md).

## Grant a role access to a portal

As an administrator, open **System settings → Permission management → Roles and permissions**, edit the role and open the **Portals** tab. It lists the application's portals and their pages.

### Enable portal access

Select the checkbox next to the portal name. The count beside it shows how many page grants are open, for example **Open 2/3**.

Clearing the checkbox disables the page controls but preserves their selections. Enable it again to restore them.

### Grant access to selected pages or all pages

Select the pages under the portal. Their labels come from the [portal routes](develop-a-portal.md#define-page-routes). Pages that share a grant appear as one option and open together.

**All pages** covers the portal's pages, including pages added later. Selecting it disables individual controls and preserves their selections. Clear **All pages** to restore the individual settings.

New pages stay closed by default until explicitly granted, unless **All pages** is selected.

Save and reopen the role to confirm the settings persisted.

### Verify access with member accounts

Sign in with an ordinary member account holding the role in a separate browser session. An unrestricted administrator cannot demonstrate the restrictions. If the member has multiple roles, account for grants from all of them.

For example, grant a role access to Overview and Materials in Inventory and leave Stock unchecked.

| Check | Expected result |
| --- | --- |
| Look for Inventory in My portals | Visible |
| Look for Stock in the sidebar | Hidden |
| Open `/main/portals/inventory/stock` directly | Access denied |
| Disable portal access and open `/main/portals/inventory` | Access denied. Inventory disappears from My portals. |

Replace `/main` if your application uses another base path. Members without any portal grants see a message in My portals that no portals are available.

If every permitted page needs a record ID, such as `materials/:id`, opening the portal from My portals shows a message directing the member to a record link.

## Declare page permissions

The [portal routes](develop-a-portal.md#page-permissions) generate page grants automatically:

- Each top-level page has a grant keyed by `name`. Its label comes from `navigation.title`, falling back to `breadcrumb.title`.
- Pages with the same `group` share a grant.
- Child pages inherit the parent grant by default. Set `access: 'own'` to give a child its own grant. Opening a child also requires access to every ancestor. A child grant can stay selected while its parent is closed, but the child cannot open.
- A page with `authz: 'skip'` opens for anyone who can enter the portal and has no checkbox on the **Portals** tab.

Changing a published page's name or `group` changes the grant key, so existing role selections no longer match. To rename a page, keep the former key as its `group`. Changing `nocobase.portal.key` changes the portal URL without invalidating grants.

## Protect business APIs

Hiding pages and navigation does not enforce server permissions. Before a request reaches an endpoint under `/api/portals/<key>`, multi-portal checks that the caller is authenticated (`401` otherwise), the portal is installed (`404`) and the caller has portal access (`403`). Page grants do not participate in endpoint checks.

The endpoint must then enforce the required business action and data scope. To configure business actions alongside pages on the **Portals** tab, see [Define portal APIs](develop-a-portal.md#define-portal-apis).

Generic table CRUD endpoints (`/api/<table>`) use table permissions and bypass the portal checks. Test endpoints directly with an unprivileged account and verify that restricted operations, records and fields are inaccessible.

## Portal grants for API keys

A scoped API key can have portal and page grants within its owner's permissions. Each request checks the owner's current permissions, so revoking a grant from the owner immediately limits the key. Portal business APIs apply the same checks as for a signed-in user.

Portal management APIs require a user session and reject API keys.
