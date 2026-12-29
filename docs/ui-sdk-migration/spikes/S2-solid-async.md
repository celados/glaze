---
type: Research
title: 'Spike S2: Solid 2 async state with UI SDK primitives'
status: measured
date: 2026-11-15
---

# Spike S2: Solid 2 async state with UI SDK primitives

**Conclusion: they compose.** Business and async state live in Solid 2 (async memos, `Loading`,
`Errored`, `isPending`, `latest`, `action`, `createOptimistic`) and reach a UI SDK block only as
props (controlled `value` / `open` / `checked`, `items`, `disabled`); the block's callbacks only
start an action. Nothing new in UI SDK blocks it. What stays the app's job: who owns the async
source, where `Loading` and `Errored` sit, and the order of concurrent responses.

Measured on Solid 2.0.0-rc.21 and UI SDK 0.1.0-beta.2, raw primitives, no styled component, on
the dev server and on the production Storybook build: 17 of 17 probes each, identical results.
Promise-backed async memos only; live sources and controlled inputs pending at first render are
covered by [#523](https://github.com/vercel-labs/ui/issues/523), patched since in the repack Glaze
installs (`@celados/ui-sdk-solid` 0.1.0-beta.2-celados.1; `oncePending` removed). The stories,
the Playwright spec (each request held and released by the test, so pending, failure and response
order are exact) and the raw results are on branch `spike/solid-async-ui-sdk` (`bebf4988`):
`stories/spikes/solid-async.stories.tsx`, `tests/spikes/solid-async.spec.ts`,
`tests/spikes/solid-async.results.json`.

## Results (dev and production alike)

| Scenario                                                                  | Result                                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Select with async `items`, source above `Loading`: first load             | Works: fallback, then the list; one request                                                                        |
| Same, wrapped in `oncePending`                                            | Works; the gate does not rebuild an open list                                                                      |
| Either: refetch while the list is open                                    | Works: same list node, focus kept, new item appears, Escape returns to the trigger                                 |
| Select / Switch saved through an action with an optimistic value: success | Works: new value at once, busy until confirmed, then idle                                                          |
| Same: failure                                                             | Works: rolls back, error shown                                                                                     |
| Same: two saves, responses in order                                       | Works: the last choice stands                                                                                      |
| Same: two saves, **responses out of order**                               | **Breaks the last choice**: the older response overwrites it. App protocol, not a UI SDK defect                    |
| Popover content reads a pending value directly                            | Works; the first open waits for the data (no top layer meanwhile), then focuses the input                          |
| `Loading` inside the popover content                                      | Works, but an input that arrives late is **not focused**: `initialFocus` runs only at open                         |
| Data resolved before the popover is built                                 | Works: opens with the input focused                                                                                |
| Any of the three: refetch while open                                      | Works: old text kept, same input node, focus kept                                                                  |
| Any of the three: Escape during a refetch                                 | Works: closes at once, focus back on the trigger, the data arriving does not reopen it                             |
| `Errored` replacing a whole open block                                    | Cleans up (top layer empty, other popups work), but **focus falls to `body`**: the trigger was inside the boundary |
| SSR and hydration with server-resolved items                              | Not measured: needs an async SSR fixture                                                                           |

## Rules

1. **The async source has a stable owner; `Loading` wraps the block that waits for it.** Never
   read a pending value in a component's setup, and never re-key a popup to show loading.
2. **A UI SDK root whose controlled input (`value`, `open`, `checked`) may be pending at first
   render needs nothing around it** (changed 2026-11-15): with the repack Glaze installs, every
   UI SDK root renders in a scope of its own (#523), so the pending read suspends that scope and
   the app's `Loading` shows its fallback. `oncePending` is gone. Pass the input straight through
   and never read it in a component's own body: that read would still unwind to the component
   above.
3. **A popup that must be editable when it opens gets its data before it opens.** Resolve outside
   and pass it in. Loading inside the content shows the shell first but loses initial focus.
4. **Busy marks the input that changed.** In the action, write the requested value and the
   optimistic overlay; show `isPending(requested)` as `aria-busy="true"` / `"false"` (strings: a
   boolean passed through a primitive renders `aria-busy=""`) and `data-busy`. The optimistic
   value is for display, never treated as confirmed; `latest(x)` is not confirmed data either.
5. **Callbacks only start an action; confirmation and rollback happen inside it.** With a server
   that confirms through a refetch or a live echo, hold the action until the authoritative value
   arrives.
6. **Concurrent saves to one field need an ordering protocol**: a revision the client can compare,
   or no concurrent submits for that field. "Set confirmed when the response arrives" is wrong.
   A busy attribute does not block input.
7. **`Errored` wraps the creation of the source, and the trigger stays outside it** (or only the
   content is replaced): UI SDK cannot restore focus to a node the boundary removed.
8. **Closing and error cleanup are checked on their own**: top layer empty, other popups and
   outside clicks still work. (Listener and heap leaks were not audited.)

Minor findings, in the [backlog](../backlog.md): a late input inside an open popup is not
focused; a boolean `aria-busy` through a primitive renders as `aria-busy=""`.

The rules are written for apps in the `solid2` skill (`celados/agents`,
`skills/solid2/references/ui-sdk-blocks.md`).
