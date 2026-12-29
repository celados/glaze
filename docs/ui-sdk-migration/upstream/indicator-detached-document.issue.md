# Core: `bindIndicator` observes a null `documentElement` when the list binds before it is connected (0.1.0-beta.18)

> Status (2026-11-28, `@celados/ui-sdk-*` 0.1.0-beta.18-celados.3): patched in the repack; filed upstream.

Filed: https://github.com/vercel-labs/ui/issues/1431

## What happens

Since 0.1.0-beta.18, `bindIndicator` (`packages/core/src/foundation/selection/indicator.ts`, used by Tabs, Segmented Control, Navigation Menu and Carousel indicators) throws when the list binds before it is in the page:

```
TypeError: Failed to execute 'observe' on 'MutationObserver': parameter 1 is not of type 'Node'.
```

(jsdom: `TypeError: The provided value is not of type 'Node'`.)

The new `dir` watcher observes `list.ownerDocument.documentElement`. A list bound while it is still in a framework's template clone (Solid clones from `<template>` content, whose inert document has no `documentElement`) has `isConnected === false` and `ownerDocument.documentElement === null`. Seen with `@ui-sdk/solid` when a Segmented Control renders inside a `<For>` that binds late. 0.1.0-beta.16 had no `dir` watcher and does not throw.

## Suggested fix

Observe the document the list will live in: its own once connected, else the global one, and skip when neither has a root:

```ts
const list = options.list()
const root = (list?.isConnected ? list.ownerDocument : globalThis.document)
	?.documentElement
if (list && root) {
	flips?.observe(root, { attributeFilter: ['dir'], subtree: true })
}
```

`dir` changes on the page document either way, so nothing is missed.
