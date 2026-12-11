# NocoITAM Agents page docs: verification

Covers the NocoITAM pages updated for the Agents page (nocobase/NocoITAM#159, branch `template-upgrade-3.0.0-beta.1`, commit `1dd271a4`) and the eleven screenshots under `public/assets/apps/itam/`.

## Screenshots

Captured on 2026-12-11 from a local NocoITAM development server with its demo data, signed in as the initial administrator. Each was captured with Playwright's Chromium at 1800 × 1000 CSS pixels and device scale factor 2 (3600 × 2000 PNG), with the English interface and the Light theme, and is not cropped. The interface language was switched through the account menu and switched back to Chinese afterwards. No UI state, record or model answer was fabricated or edited. The demo data is the Chinese demo, so some record values (categories, names, faults) are in Chinese. All three languages' pages share the same images.

| Asset | Captured state |
| --- | --- |
| `agents.png` | `/agents`: Asset Steward under Ask; the approval assistant, MDM difference follow-up and form capture under Works in the background |
| `assistant-settings.png` | `/agents/assistant`: available models, default model and the ask-box switch |
| `approval-assistant-settings.png` | `/agents/approvals`: model, skill, instructions, the Sent for approval trigger and How it did |
| `form-capture-settings.png` | `/agents/forms`: setup and the five form groups, with the Receiving from delivery notes card below |
| `chat-panel.png` | The conversation panel opened with ⌘J on `/agents`, showing Asset Steward's empty-conversation greeting |
| `business-guidance.png` | `/agents/guidance` with the business guidance the demo ships |
| `mdm-follow-up-settings.png` | `/agents/device-sync`: setup, the After an MDM sync trigger and How it did |
| `mdm-review-plan.png` | `/device-sync`, Mismatched tab: the administrator's follow-up plan above the differences |
| `inbox-approval-suggestion.png` | `/inbox`, Pending: the approval assistant's suggestion on PO-000044 beside the request |
| `purchase-ai-organise.png` | Purchases › New purchase order, on the AI organise tab, before anything is pasted |
| `global-search-ai.png` | ⌘K › Ask AI with the question "Which devices are in repair right now? Answer in English.", answered by the local model through Asset Steward's tools |

The global search question asks for English because the local model answered an unqualified English question in Chinese. One answer said the wrong repair was due soonest and was not used. Capturing the answers saved five conversations in the administrator's history; nothing else was changed, and the purchase order dialog was closed without saving.

## Checks

- `pnpm doc:test`: 126 passed.
- `pnpm doc:build`: 931 pages built.
