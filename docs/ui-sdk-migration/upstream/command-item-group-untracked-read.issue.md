# Solid: `CommandItem` reads its group outside a tracking scope (`STRICT_READ_UNTRACKED` in dev)

> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).

Filed: https://github.com/vercel-labs/ui/issues/581

## What happens

In a development build with Solid 2, every `CommandItem` inside a `CommandGroup` logs:

```
[STRICT_READ_UNTRACKED] Reactive value "merge" read directly in <CommandItem> will not update.
```

`CommandItem` (`@ui-sdk/solid/dist/solid/command.jsx`) reads its group in the component body:

```js
const group = useAround(commandPrimitive, 'group')?.().id
```

The group id is fixed for the item's lifetime, so behaviour is right, but the console gets one
warning per item.

## Reproduction

```tsx
import {
	Command,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandList,
} from '@ui-sdk/solid/command'

;<Command>
	<CommandInput aria-label="Search" />
	<CommandList>
		<CommandGroup>
			<CommandGroupLabel>Actions</CommandGroupLabel>
			<CommandItem value="a" label="Alpha" />
			<CommandItem value="b" label="Beta" />
		</CommandGroup>
	</CommandList>
</Command>
```

Run it in a Vite dev server with `solid-js` 2.0.0-rc.21 and open the console.

## Expected

No warning: read the group inside the item's `item()` accessor, or with `untrack`.

## Versions

`@ui-sdk/solid` 0.1.0-beta.2, `solid-js` 2.0.0-rc.21.
