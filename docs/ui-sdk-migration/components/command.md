# Command on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `commandStyle()` / `commandStyleList()`;
> the component imports public layers only, and `stories/fluid/command-composed.tsx` builds it from
> the public layers ("Composed from the layers").

A search field over an always-open list of actions (the old command menu). UI SDK owns the field's `combobox` role, ranking, match marks, pages, shortcuts, pending actions and status; Glaze adds the raised panel, the field row, Select's rows with keycaps and a page chevron.

| Field            | Value                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI SDK entry     | `@ui-sdk/solid/command` (0.1.0-beta.2-celados.2)                                                                                                                               |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/command.md`                                                                                                                        |
| Twin             | Select (rows, keycaps); the field from Combobox                                                                                                                                |
| Styled file      | `src/components/command.tsx`                                                                                                                                                   |
| Style file       | `src/styles/command.stylex.ts`, `src/stylex/command.ts` (`@celados/glaze/stylex/command`)                                                                                      |
| Seam             | `src/primitives/command.ts`                                                                                                                                                    |
| Tests            | `tests/storybook/command.spec.ts`, `tests/conformance/command.contract.ts`, `tests/ssr/hydration/components/command.spec.ts`, `tests/storybook/pending-values/command.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                              |

## Shape

```tsx
<Command items={commands} onAction={run}>
	<CommandInput
		aria-label="Search commands"
		placeholder="Type a command or search…"
	/>
	<CommandEmpty>No results found.</CommandEmpty>
	<CommandList />
</Command>
```

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/command.stories.tsx`.

| Scenario                                            | On UI SDK                                            | Test                          |
| --------------------------------------------------- | ---------------------------------------------------- | ----------------------------- |
| Platform shortcut glyphs on the server              | UI SDK `CommandShortcut`                             | hydration fixture             |
| Roles, names, groups, first row highlighted         | UI SDK                                               | spec: semantics…              |
| Arrows skip disabled rows; Home/End; Enter runs     | UI SDK: Home and End stay in the field for the caret | spec: keyboard…, contract     |
| Filtering, empty state, caret keys                  | UI SDK                                               | spec: filtering…              |
| IME composition keeps its keys                      | UI SDK                                               | none: UI SDK owns it          |
| Pointer lights rows, picks, keeps the field focused | UI SDK                                               | spec: the pointer…            |
| The highlighted row is filled (one sliding surface) | Glaze: `attachFluidHover` on the list, `highlight()` | spec: the highlighted row…    |
| Tabs and filters under the field                    | dropped: a composition (pattern)                     | none                          |
| Short list without a footer; footer hints           | dropped: a composition (pattern)                     | none                          |
| Scroll keeps the highlighted row in view            | UI SDK                                               | spec: a long list…            |
| Dialog with Mod+K                                   | dropped: a composition (pattern; Dialog + Command)   | none                          |
| Releases layers, observers and springs on unmount   | —                                                    | spec: leak (production build) |

## Gaps

- **Rows from `CommandList`'s state function** (the docs' items-as-data) log hydration key misses
  on raw parts too; composed rows hydrate cleanly, so the hydration fixture uses composed rows.
  Minor, backlog.
- **Dev-only warning**: every `CommandItem` inside a `CommandGroup` logs an untracked-read warning
  (UI SDK reads the group id in the item body). Minor, backlog.
- Escape keeps the list (it never closes: no popup); the contract marks APG's "Escape closes its
  popup" as `known`.
