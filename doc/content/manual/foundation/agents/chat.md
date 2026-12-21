---
title: My conversations & side panel
metaDescription: Chat with online agents using NocoBase 3's slide-over panel, keyboard shortcuts, or /chat workspace, including lossless draft handoff, attachments, web search, page context, approval cards, read-only snapshot sharing, and /me/agent preferences.
---

Members work with online agents in two places: the right-side **Agent panel** available on any business page, and the full-page **My conversations** (`/chat`) workspace for deeper sessions. Every signed-in member can also customize personal defaults under **Personal settings › Agent** (`/me/agent`).

## Opening and switching layouts

### Right-side panel and keyboard shortcuts

Open the Agent panel from any page:

- Click `✦` in the top-right header (shows an attention badge whenever a conversation has an unread reply, error, or pending confirmation);
- Press **`⌘J`** (macOS) or **`Ctrl+J`** (Windows / Linux): opens and focuses the composer when closed, moves focus in when open, or closes the panel when focus is already inside;
- Click an **Ask Agent** button on a business page to open the panel with that record already attached.

![Docked Agent side panel open beside the main application page, letting users view replies and ask follow-up questions in context](/assets/manual/foundation/agents/chat-panel.webp)

The panel adapts automatically to viewport width and remembers open state per user:

- **Wide screens (≥ 1280 px)**: Opens **docked** beside main content; drag the left border to resize (`360–960 px`, up to `50vw`; double-click or press `Home` to reset to `420 px`).
- **Medium screens (768–1279 px)**: Floats over the right edge so page tables are not squeezed.
- **Mobile (≤ 767 px)**: Opens as a full-screen drawer with swipe-right and Back-button dismissal.

### Full-page workspace and lossless draft handoff

Click **Open full page** in the panel header—or go directly to `/chat` (`/chat?draft=1` for a blank draft)—to open the responsive **My conversations** workspace (three columns on wide viewports: conversation list, thread, and details; single column on narrow screens):

![Full-page My conversations workspace showing search, filters, day-grouped conversation list, active thread, and composer controls](/assets/manual/foundation/agents/chat-workspace.webp)

- **Lossless handoff**: Switching from the side panel to full page carries unsent text, uploaded attachments, pinned page context, and model selections straight into `/chat?draft=1` without creating an empty server conversation until you send. From desktop `/chat`, click **Open in side panel** to dock the conversation back beside the page you came from.
- **No duplicate composers**: Entering `/chat` closes the side panel automatically, and `⌘J` / `Ctrl+J` focuses the page composer directly.

## Starting conversations and daily interaction

### Choosing agents, models, and runtimes

- **New conversations**: Pick any **Chat Agent** or **Coding Agent** you are allowed to chat with. The default order is: last used → personal default → team default → first available Chat Agent.
- **Mid-conversation switching**: In an idle **Chat Agent** thread, you can switch to another permitted model (adopting its default reasoning effort and web search settings). In a **Coding Agent** thread, you can adjust reasoning effort per message or switch to another online runtime for the next turn. On narrow composers, effort, runtime, and web search fold into the **Conversation options** button.

### Attachments, web search, and page context

- **Attachments**: Click the paperclip, paste screenshots from your clipboard, or drag and drop files anywhere onto the thread (up to **10 files per message**; per-file size follows the default [File storage](../file-storage.md) disk limit, 20 MiB by default). Safe raster images (`png`, `jpg`, `gif`, `webp`, `avif`) preview inline while other files stay download-only; discarded uploads are purged automatically.
- **Web search (Chat Agent only)**: When enabled for a supported official model under [Agents management](agents.md), toggle the **globe icon** in the composer. Searches run in isolation—system prompts, attachments, and business records are never forwarded to the search API—and results show expandable source links.
- **Page context**: On pages wired with context or opened via **Ask Agent**, record and filter chips appear above the composer (clickable to preview or remove); text highlighted on the page is also captured. The server resolves business references using your own permissions, never widening data access.

### Confirmation cards, queueing, stop, and resend

- **Human-in-the-loop confirmation**: Sensitive tool calls render an inline amber confirmation card showing the action and arguments. Click **Approve** to proceed or **Deny** (with an optional reason); completed decisions collapse into a compact receipt.
- **Queue and withdraw**: You can queue follow-up messages while an agent is still working; unclaimed queued messages on Coding Agent runs can be withdrawn.
- **Stop**: When the composer is empty during a run, Send becomes **Stop** to abort the active reply or cancel the runtime execution.
- **Edit, resend, and regenerate (Chat Agent only)**: When a thread is idle, unarchived, and unshared, you can edit a past user message or regenerate an assistant reply. Doing so permanently removes later messages in the thread (without undoing prior tool side effects).

## Managing conversations, linked records, and snapshot sharing

### Search, filters, rename, and archive

- **Search and filters**: Search titles and message text, filter by **Agent**, **Source**, and status pills (**All / Needs me / In progress**), or switch to **Archived** at the bottom of the list.
- **Rename, archive, and delete**: Edit titles inline (manual titles stop automatic renames). Press **`E`** or click archive to tuck old threads away (archived conversations purge automatically after 30 days by default and can be restored anytime). Deleting a conversation permanently removes its messages, attachments, links, and shares.

### Read-only snapshot sharing and linked records

- **Read-only snapshot sharing**: Choose **Share** from the conversation menu to share a **point-in-time read-only snapshot** (up to the latest completed turn, excluding in-progress or approval-waiting turns) with specific authenticated members—no anonymous public links exist. You can click **Update** later to advance the snapshot or **Revoke** access immediately; any linked records inside the snapshot are still checked against each viewer's own permissions.
- **Linked business records**: Conversations tied to business objects display summary chips in the header and grouped links in the details column so you can jump straight to related records or unlink them.

## Personal Agent preferences

Open **Personal settings › Agent** (`/me/agent`) from the account menu to configure personal defaults without needing admin rights:

![Personal settings › Agent page showing default chat agent, reasoning effort, runtime preference, personal runtimes, and 30-day personal usage](/assets/manual/foundation/agents/me-agent.webp)

- **Preferences**: Auto-saves **My default chat agent** (overrides team default), **My reasoning effort** (overridable per conversation), and **Runtime preference** (`Automatic`, `My runtimes first`, or `Team runtimes first`; falls back automatically when busy or offline).
- **Runtimes I added**: View runtimes you own (personal or shared) and click **Add a runtime** to connect a personal runtime for your own runs.
- **My usage**: Review your personal **last 30 days** of runs, tokens, and estimated cost broken down by agent.

## Related guides

- Configure available agents and the team default: [Agents management](agents.md)
- Wire Ask Agent buttons and AI form drafting into business pages: [Online Agents](../../agent/online-agent.md)
- Show or hide My conversations in the main navigation: [Pages & menus](../pages-and-menus.md)
- View team-wide analytics and set model prices: [Usage & prices](usage.md)
