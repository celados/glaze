# Button on UI SDK

Built on UI SDK `0.1.0-beta.24`.

| Field        | Value                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/button` (`Button`)                                                                                      |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/button.md`                                                                 |
| Files        | `src/components/button.tsx`, `src/stylex/button.ts`, `src/styles/button.stylex.ts`, `src/styles/button-vars.stylex.ts` |

## Shape

```tsx
<Button label="Save" onClick={save} />
<Button variant="secondary" size="compact" leadingIcon={IconSettings} label="Settings" render={(p) => <a {...p} href="/settings" />} />
<Button leadingIcon={IconPlus} aria-label="Add" />
<Button variant="secondary" label="Search" shortcut="mod+k" />
<Button type="submit" label="Submit" loading={saving()} />
```

- `buttonStyle(options)` returns `{ root, label, icon, shortcutCap }` part functions; `button(options, ...styles)` survives as root sugar (`buttonStyle(options).root(...styles)`).
- `root` is always a centered `inline-flex` row with `size.buttonGap`, so bare glyph + label children on `button()` align automatically; `row`, `buttonIcon()`, `buttonIconStyleList()`, and `buttonVars.iconMargin` are removed.
- `::before` stays the 1px press-collapse surface; `::after` combines the 44px coarse-pointer touch target at rest with the pure-CSS loading spinner under `[aria-busy="true"]`.
- `Button` withholds `children` (data props `label`, `leadingIcon`, `trailingIcon`, `shortcut`, `loading`); free-form content or `busyContent` composes `@ui-sdk/solid/button` with `buttonStyle()` / `button()` directly.
- `render` wraps UI SDK's `partProps` via `merge` from `solid-js` to inject `aria-busy` for external `loading` without eagerly evaluating `partProps.children` (hydration safe), while letting UI SDK's own async `onClick` pending state win.

## Scenarios

| Scenario                                                                                                         | Coverage                                                        |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Variants, sizes, icons, shortcut, loading, disabled, links, inverse                                              | `stories/fluid/button.stories.tsx`, `site/src/content/button/*` |
| Held busy / open-popup / dialog-trigger states                                                                   | `tests/storybook/button-held.spec.ts`                           |
| Async pending spinner (plain, CSP, forced-colors, light/dark)                                                    | `tests/storybook/button-pending.spec.ts`                        |
| Flex alignment (component + bare glyph on `button()`), truncation, coarse touch target, `loading`, `render` link | `tests/storybook/button.spec.ts`                                |
| Keyboard (Enter, Space), disabled, `focusableWhenDisabled`, form submit/reset, link semantics                    | `tests/conformance/button.contract.ts`                          |
| SSR + production hydration (`<Button>`, `loading`, icons, `render` → `<a>` with ref & `onClick`)                 | `tests/ssr/hydration/components/button.{tsx,spec.ts}`           |

## Gaps

- External `loading` does not emit UI SDK's `pendingAnnouncement` live region (documented on `ButtonProps.loading`: `pendingAnnouncement` applies only to UI SDK's built-in async `onClick` pending state).
- Upstream UI SDK (`0.1.0-beta.24`): on SSR, `Button` with `render={(p) => <a {...p} href="…" />}` emits `type="button"` and `disabled` on `<a>` until client bind corrects them; for pre-hydration disabled links, omit `href` when disabled (tracked in `docs/ui-sdk-migration/backlog.md`).
