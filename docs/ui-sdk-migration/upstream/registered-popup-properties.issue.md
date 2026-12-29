> Filed upstream: https://github.com/vercel-labs/ui/issues/525 (2026-11-14).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw `@ui-sdk/solid/popover`, Chrome for Testing: first box 300px, second 100px, `--available-width` empty; this time already at the first read after load, before the 1.5 s mark).

Title: Mounting a popup registers `--available-height` and `--available-width` as non-inheriting for the whole document

### What happens

Once one positioned popup has mounted, open or not, the custom properties
`--available-height` and `--available-width` stop inheriting everywhere in the document.
Any other code on the page that sets one of them on an ancestor and reads it on a
descendant gets the fallback instead of the value. Both names are generic and are used the
same way by other positioning code (Radix prefixes its own, `--radix-popover-content-available-width`;
Zag and Ark use these exact names on a positioner and read them on its content), so a page
that mixes libraries, or an app with a variable of the same name, changes layout when the
first popup mounts.

The registration is in `@ui-sdk/core`, `src/foundation/platform/style.ts`
(`dist/foundation/platform/style.js`):

```js
function registerUninherited(names) {
  ...
  CSS.registerProperty({ name, syntax: "*", inherits: false });
```

called from `src/foundation/platform/position.ts` with

```js
var roomVariables = ["--available-height", "--available-width"];
function preparePosition() {
  ...
  ahead(() => registerUninherited(roomVariables));
}
```

`preparePosition` runs when a popup instance is made (`placement.prepare` in
`foundation/popups/popup-features`), and `position()` registers again when it places the
content. `CSS.registerProperty` is per document and cannot be undone, so the effect outlasts
the popup.

### Minimal reproduction

```tsx
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/solid/popover'

export function Repro() {
	return (
		<>
			<Popover>
				<PopoverTrigger>Open</PopoverTrigger>
				<PopoverContent>Content</PopoverContent>
			</Popover>
			<div style={{ '--available-width': '100px', '--other-width': '100px' }}>
				<div
					style={{ width: 'var(--available-width, 300px)', height: '10px' }}
				/>
				<div style={{ width: 'var(--other-width, 300px)', height: '10px' }} />
			</div>
		</>
	)
}
```

Measured without ever opening the popover:

| When                                  | First box | Second box | `getComputedStyle(first).getPropertyValue('--available-width')` |
| ------------------------------------- | --------- | ---------- | --------------------------------------------------------------- |
| On load and 200 ms later              | 100px     | 100px      | `100px`                                                         |
| 1.5 s later (after the idle callback) | 300px     | 100px      | empty                                                           |
| After opening and closing the popover | 300px     | 100px      | empty                                                           |

A page with no popup keeps 100px for both. `--available-height` behaves the same.

### Versions

`@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21, Chromium 156.

### Expected

Mounting a popup does not change how a custom property behaves outside the popup. A
component's own variables can be non-inheriting without claiming an unprefixed name for the
whole document.

### Suggestion

Namespace the registered names, for example `--ui-available-height` and
`--ui-available-width`, as the scroll area's frame variables already are
(`--scroll-area-progress-y`, registered through the same `registerUninherited`), and document
them under that name. If the unprefixed names have to
stay for compatibility, they can be set as plain, unregistered properties that alias the
registered ones, so nothing global changes for a page that already uses them.

Happy to open a PR.
