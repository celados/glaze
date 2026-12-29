# Separator on UI SDK

Batch `next-batch/leftovers` (twin: Progress, files and typing), UI SDK 0.1.0-beta.2 through the
repack. New in Glaze: no Ark/Zag predecessor, so no inherited scenarios.

| Field        | Value                                                                                  |
| ------------ | -------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/separator`                                                              |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/separator.md`                              |
| Files        | `src/{primitives,stylex,components}/separator.ts(x)`, `src/styles/separator.stylex.ts` |

## Shape

```tsx
<Separator />
<Separator orientation="vertical" />
<Separator decorative inset strong styles={…} render={(props) => <hr {...props} />} />
```

- FF's hairline (the menu's divider, the border ink at 60%); `strong` is the full border ink,
  `inset` keeps a gap from the ends. The axis is UI SDK's `data-orientation`; a vertical line
  stretches to its row. `children` is withheld.
- `stylex/separator` styles any element with `data-orientation`; Toolbar's separator wears it.

## Scenarios

| Scenario (UI SDK page)                       | Test                                |
| -------------------------------------------- | ----------------------------------- |
| Announced with its orientation               | contract; hydration                 |
| Decorative: `role="none"`, no orientation    | contract; spec                      |
| Not focusable                                | contract                            |
| Vertical spans the tallest item in its row   | spec (story StackedContent)         |
| Rows, inset; strong                          | spec                                |
| Native attributes, `render`, `class`/`style` | spec (story NativeProps, an `<hr>`) |
| Composed from the layers                     | spec                                |

## Gaps

- No leak check: the separator holds no listener or state.
