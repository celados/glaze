> Filed upstream: https://github.com/vercel-labs/ui/issues/533 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream by documentation in 0.1.0-beta.7: Tabs' page says a layout with the panels first needs `defaultValue` or a controlled `value` to render its panel on the server. The behavior is unchanged (tests/ssr/hydration/components/tabs.spec.ts).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Tabs without `defaultValue`: with the panels before the list, the server selects the first tab and renders no panel

### What happens

Without `value` or `defaultValue`, Tabs selects "the first enabled tab". On the server, that
depends on render order. With the list before the panels the server HTML is right (first tab
selected, its panel rendered). With the panels before the list (a bottom tab bar, a phone layout)
the panels render before any tab has registered, so none of them is selected: the server HTML has
the first tab selected and **no panel**. The client renders the panel at hydration (no hydration
warning), so the page shows an empty content area until the bundle runs.

`checkServer` already says why: it reports both orders without a default as reading options.

### Minimal reproduction

Core only, no framework, with `@ui-sdk/core/testing`:

```js
import { tabs } from '@ui-sdk/core/tabs'
import { checkServer } from '@ui-sdk/core/testing'

const panelsFirst =
	'<root><panel value="a">PA</panel><panel value="b">PB</panel><list><tab value="a">A</tab><tab value="b">B</tab></list></root>'

checkServer(tabs, {}, panelsFirst)
// throws: checkServer found 4 problems:
// - `panel` "a" reads option `value`
// - `panel` "b" reads option `value`
// - `tab` "a" reads option `value`
// - `tab` "b" reads option `value`

checkServer(tabs, { defaultValue: 'b' }, panelsFirst)
// <div data-slot="tabs"><div data-slot="tabs-panel" role="tabpanel" … data-selected>PB</div>
//   <div data-slot="tabs-list" role="tablist">…aria-selected="true" data-selected>B</button></div></div>
```

The list-first markup without a default throws the same four problems. Rendered through
`@ui-sdk/solid/tabs` on the server (Solid 2 `renderToString`, then `hydrate`), panels first and no
default:

```html
<div data-slot="tabs">
	<div data-slot="tabs-list" role="tablist" aria-label="Sections">
		<button
			data-slot="tabs-tab"
			role="tab"
			…
			aria-selected="true"
			data-selected
		>
			A
		</button>
		<button data-slot="tabs-tab" role="tab" … aria-selected="false">B</button>
		<span data-slot="tabs-indicator" role="presentation"></span>
	</div>
</div>
```

No `tabpanel` at all; after hydration panel A is there. Reproduced twice with `checkServer` and
on two server renders.

### Versions

- `@ui-sdk/core` 0.1.0-beta.1, `@ui-sdk/solid` 0.1.0-beta.1, Solid 2.0.0-rc.21

### Expected behavior

Either the server resolves "the first enabled tab" independent of render order (the panels could
be rendered once the tabs are known, or the first panel could stand in), or the docs say that a
server-rendered Tabs needs `value` or `defaultValue`, as Server Rendering already says for ids
("render order matters"). Today only `checkServer` hints at it.
