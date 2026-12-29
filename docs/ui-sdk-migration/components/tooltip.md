# Tooltip on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/tooltip.ts`
> (`@celados/glaze/stylex/tooltip`, `tooltipStyle(options)` → `content`, `shortcut`, and
> `tooltipStyleList`): the inverted caption label on the `fast` anchored motion.

| Field            | Value                                                   |
| ---------------- | ------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/tooltip` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/tooltip.md` |
| Twin             | HoverCard                                               |
| Styled file      | `src/components/tooltip.tsx`                            |
| Style file       | `src/styles/tooltip.stylex.ts`, `popup.stylex.ts`       |
| Seam             | `src/primitives/tooltip.ts`                             |
| Exempt           | `ssr`                                                   |

## Shape

```tsx
<Tooltip shortcut="mod+s">
	<TooltipTrigger render={(trigger) => <button {...trigger}>…</button>} />
	<TooltipContent>Save the draft</TooltipContent>
</Tooltip>
```

With a root `shortcut`, the content draws UI SDK's `TooltipShortcut` after the text as one cap per
key (`KeyCaps` in the inverted tone, the `shortcutCaps` and `shortcutCap` parts; FF 80c6f1f).
`data-instant` (a group's second tooltip) skips the enter.

## Scenarios

| Inheritance                                              | Here                                               |
| -------------------------------------------------------- | -------------------------------------------------- |
| Basic; hover delay, names an icon button, leaving closes | spec: an icon button is named…                     |
| Description; keyboard focus opens, blur and Escape close | spec + contract                                    |
| Placement                                                | story Sides; spec                                  |
| Delay, Delays; group skips the delay                     | story Group; spec (`delay` props verbatim)         |
| Anchored; an external anchor                             | story Anchor                                       |
| Open, forceOpen                                          | `open` / `defaultOpen` verbatim (Controller story) |
| RootProvider                                             | story Controller; spec                             |
| On a disabled control                                    | story DisabledButton (aria-disabled); spec         |
| FollowCursor, Follow                                     | dropped: UI SDK's Tooltip has no cursor tracking   |
| RichContent                                              | dropped: rich content is a HoverCard or Popover    |
| Releases its label on unmount                            | dropped: mechanism                                 |

## Gaps

- (Fixed in `next-batch/leftovers`: `stylex/button` keeps pointer events on an `aria-disabled`
  button and skips its hover and press looks; the DisabledButton story is UI SDK's
  `Button disabled focusableWhenDisabled`, no local override.)
