# HoverCard on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/hover-card.ts`
> (`@celados/glaze/stylex/hover-card`, `hoverCardStyle(options)` → `content`, and
> `hoverCardStyleList`): Popover's raised surface on the `moderate` anchored motion
> (`anchoredMotionStyles` in `src/styles/popup.stylex.ts`).

| Field            | Value                                                      |
| ---------------- | ---------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/hover-card` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/hover-card.md` |
| Twin             | Popover                                                    |
| Styled file      | `src/components/hover-card.tsx`                            |
| Style file       | `src/styles/popup.stylex.ts`, `popover-surface.stylex.ts`  |
| Seam             | `src/primitives/hover-card.ts`                             |
| Exempt           | `ssr`                                                      |

## Shape

```tsx
<HoverCard>
	<HoverCardTrigger href="#hollis">@hollis</HoverCardTrigger>
	<HoverCardContent side="bottom">…</HoverCardContent>
</HoverCard>
```

`sideOffset` defaults to 6 (Popover's); the content is level +2 over its opener, shadow l3.

## Scenarios

| Inheritance                                          | Here                                                 |
| ---------------------------------------------------- | ---------------------------------------------------- |
| Default, Profile; pointer rest opens, leaving closes | spec: a resting pointer…                             |
| Keyboard focus opens it, Escape closes               | spec + contract                                      |
| Top; opens on its side                               | story Sides; spec                                    |
| Open                                                 | story Open                                           |
| OpenChangeDetails                                    | Default reports `onOpenChange` reason (story output) |
| RootProvider                                         | story Controller; spec                               |
| Re-hovering during the exit reverses it              | UI SDK's presence; not tested                        |

## Gaps

- **Open by default across hydration**: the server node of an open hover card is replaced and, on
  the shared hydration page, closes; the same on raw UI SDK. Minor (backlog line); the hydration
  test claims the trigger only.
