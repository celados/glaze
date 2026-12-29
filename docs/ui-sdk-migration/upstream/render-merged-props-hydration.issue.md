# Solid: a part whose `render` comes through merged props does not hydrate (0.1.0-beta.18)

> Status (2026-11-28, `@celados/ui-sdk-*` 0.1.0-beta.18-celados.2): patched in the repack; filed upstream.

Filed: https://github.com/vercel-labs/ui/issues/1427

## What happens

Since 0.1.0-beta.18, a server-rendered part with a function-form `render` fails to hydrate when its
props reach the part through `merge` (a wrapper that spreads two objects, the usual way to forward
props with a few of its own). The client creates its own element instead of claiming the server's:

```
Hydration key miss for "…3300": no server-rendered element carries this key (template: <button>…)
Hydration completed with 1 unclaimed server-rendered node(s)
```

The client key has one more segment than the server's: the client renders the element under more
owners. 0.1.0-beta.16 hydrates the same tree.

## Cause

`renderElement` (`src/use-primitive.tsx`) in 0.1.0-beta.18 follows a `render` that may change:

```ts
if (untrack(() => isStatic(user, 'render'))) {
	return make(untrack(() => user.render))
}
const render = createMemo(() => user.render)
return createMemo(() => {
	const current = render()
	return untrack(() => make(current))
})
```

Through `merge`, `render` is a getter, so on the client `isStatic` is false and the element is made
under two more memos. The server renders it on the static path, so the hydration keys differ.
0.1.0-beta.16 always read `render` once (`untrack(() => props.render)`).

## Reproduction

```tsx
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/solid/menu'
import { omit } from 'solid-js'

function Trigger(props) {
	return <MenuTrigger {...omit(props, 'class')} {...{ class: () => 'mine' }} />
}

;<Menu>
	<Trigger
		render={(trigger) => (
			<button {...trigger} type="button">
				Open
			</button>
		)}
	/>
	<MenuContent>
		<MenuItem value="a">A</MenuItem>
	</MenuContent>
</Menu>
```

Render on the server, hydrate on the client: the trigger is not claimed. The same trigger without
the wrapper (props not merged) hydrates.

## Suggested fix

Take the static path while the tree is server-rendered or hydrating, so both sides build the same
owners; follow a changing `render` only for parts created on the client:

```ts
if (isServer || isHydrating() || untrack(() => isStatic(user, 'render'))) {
	return make(untrack(() => user.render))
}
```

A part hydrated from the server then keeps its first `render` (as in 0.1.0-beta.16); a part created
on the client still follows a new one.
