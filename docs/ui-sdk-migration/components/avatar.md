# Avatar on UI SDK

Batch `next-batch/controls` (simple controls, twin Switch), UI SDK 0.1.0-beta.2 through the repack.

| Field        | Value                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/avatar` (`Avatar`, `AvatarImage`, `AvatarFallback`)                                            |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/avatar.md`                                                        |
| Files        | `src/{primitives,components}/avatar.ts(x)`; `src/stylex/avatar.ts` and `src/styles/avatar.stylex.ts` reworked |

## Shape

```tsx
<Avatar name="Ada Lovelace" src={url} size="lg" />
<div {...avatarStyle().group()}>
	<Avatar stacked name="Ada Lovelace" src={url} />
	<Avatar stacked name="3 more" initials="+3" />
</div>
```

- Data props: `name` (the image's `alt` and hidden text in the fallback), `src`, `initials`
  (default: from `name`). `children` is withheld; `srcset`, `loading` and custom fallbacks use the
  primitive.
- The style function is now `avatarStyle` / `avatarStyleList` (was `avatar()`), with `name`,
  `group` and the `stacked` option; the old `data-state="hidden"` selectors are gone (UI SDK hides
  the image and mounts the fallback only while needed).

## Scenarios

| Inherited scenario                                                  | Now                                                                  |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Sizes, Fallback, Recovery, Group, Toned                             | stories of the same names                                            |
| an image avatar shows the picture with its name; initials otherwise | spec and contract                                                    |
| a broken image falls back to the initials                           | spec "a broken picture falls back…"                                  |
| avatars recover after a failed image URL                            | spec "a failed picture recovers…"                                    |
| a group overlaps its avatars and counts the rest                    | spec "a group overlaps…"                                             |
| an Avatar fallback takes its hue behind ink initials                | spec "a tinted tile…"                                                |
| Sidebar                                                             | dropped: a pattern's composition                                     |
| RootProvider (outside setError)                                     | dropped: UI SDK's Avatar has no controller; the status follows `src` |
| message bubble avatars; other components' RootProvider specs        | dropped: patterns and other components                               |

## Gaps

- `src/styles/avatar.stylex.ts` is still on the `notRebuilt` list of
  `scripts/lint-dom-contract.mjs` though it no longer reads an Ark attribute; the dispatcher can
  drop it.
- No pending-values pair (no controlled input), exempted in the map.
