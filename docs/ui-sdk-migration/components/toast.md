# Toast on UI SDK

> Task 4, popup batch (2026-11-15): the look is `src/stylex/toast.ts`
> (`@celados/glaze/stylex/toast`, `toastStyle(options)` → `region`, `toast`, `glyph`, `title`,
> `description`, `actions`, `action`, `cancel`, `close`, and `toastStyleList`).

| Field            | Value                                                 |
| ---------------- | ----------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/toast` (0.1.0-beta.2)                  |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/toast.md` |
| Twin             | Popover                                               |
| Styled file      | `src/components/toast.tsx`                            |
| Style file       | `src/styles/toast.stylex.ts`                          |
| Seam             | `src/primitives/toast.ts`                             |
| Exempt           | `ssr`, `pendingValues` (no controlled value)          |

## Shape

```tsx
const toast = createToaster()
toast('Event created', { description: '…', action: { label: 'Undo', onAction } })
<ToastRegion toaster={toast} side="bottom" align="end" closeLabel="Dismiss" />
```

`ToastRegion` renders each toast (status glyph or spinner, title, description, action, cancel,
an optional × named by `closeLabel`) and withholds `children`; a toast of your own design uses the
primitive. The stack reads UI SDK's `--toast-*` variables and never sets them.

## Scenarios

| Inheritance                                         | Here                                                            |
| --------------------------------------------------- | --------------------------------------------------------------- |
| Playground, Description                             | story Default; spec                                             |
| Types, RichColors                                   | story Types; spec (status glyph by `data-type`)                 |
| Action; action and cancel run callbacks and dismiss | spec: Actions                                                   |
| PromiseToasts                                       | story Promise; spec                                             |
| Position; each opens at its corner                  | story Position (args); spec: top center                         |
| CloseButton                                         | spec                                                            |
| Expand, Stack; collapses and fans out on hover      | stories Expanded, Default; spec                                 |
| A polite live region the hotkey focuses             | spec + contract (F6, Escape)                                    |
| Reduced motion keeps the fades                      | spec                                                            |
| Hover pauses the timer                              | UI SDK's; not tested                                            |
| Swipe dismisses; a short one springs back           | UI SDK's; not tested (touch)                                    |
| Offset: per-edge distances                          | dropped: no `offset` prop; 24px is the style, `styles` restyles |

## Gaps

- The pre-bound region pins each toast with `top`/`bottom` `auto`, not `null`: a toast pinned to
  both edges is measured by UI SDK at the region's height (found by the Position spec, fixed).
