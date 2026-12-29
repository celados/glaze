# Token input on UI SDK

> List batch (2026-11-15, `next-batch/lists`): the look is `token-inputStyle()` / `token-inputStyleList()`;
> the component imports public layers only, and `stories/fluid/token-input-composed.tsx` builds it from
> the public layers ("Composed from the layers").

Glaze's tags input: a multi-line text field whose tokens (people, files, tags) are chips in the text. UI SDK owns the editor, caret and deletion around tokens, undo, clipboard, submit, the form input and the Trigger Menu; Glaze adds the field box with its placeholder and the token chip with an optional glyph and a remove glyph.

| Field            | Value                                                                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/token-input` (0.1.0-beta.2-celados.2)                                                                                                                                           |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/token-input.md`                                                                                                                                    |
| Twin             | Select (the field box from the control frame, tag chips)                                                                                                                                       |
| Styled file      | `src/components/token-input.tsx`                                                                                                                                                               |
| Style file       | `src/styles/token-input.stylex.ts`, `src/stylex/token-input.ts` (`@celados/glaze/stylex/token-input`)                                                                                          |
| Seam             | `src/primitives/token-input.ts`                                                                                                                                                                |
| Tests            | `tests/storybook/token-input.spec.ts`, `tests/conformance/token-input.contract.ts`, `tests/ssr/hydration/components/token-input.spec.ts`, `tests/storybook/pending-values/token-input.spec.ts` |
| Server rendering | exempt from `test:ssr` (the hydration fixture covers server HTML)                                                                                                                              |

## Shape

```tsx
<TokenInput value={value()} onValueChange={setValue} tokenIcon={iconFor}>
	<TokenInputEditor
		aria-label="Message"
		placeholder="Type @ to mention someone…"
	/>
	<TriggerMenu triggers={[{ char: '@', type: 'mention', items: people }]}>
		…
	</TriggerMenu>
</TokenInput>
```

## Scenarios

Inherited from [inheritance](../inheritance.md); old story names are
not carried over, every state has a story in `stories/fluid/token-input.stories.tsx`.

| Scenario                                           | On UI SDK                                                               | Test                             |
| -------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------- |
| Adds, highlights and removes tags by keyboard      | Backspace removes a token whole; `tokenDeletion="select"` selects first | spec: Backspace…, tokenDeletion… |
| A chip's remove button deletes it                  | `TokenInputTokenRemove`                                                 | spec: a token’s remove glyph…    |
| Double-click edits a chip; duplicates refused      | dropped: mechanism (tags input); tokens are not edited in place         | none                             |
| Enter while composing (IME) leaves the text        | UI SDK                                                                  | none: UI SDK owns it             |
| `max` refuses further tags                         | dropped: no UI SDK option                                               | none                             |
| Read-only and disabled chips have no remove button | remove glyph hidden on `data-readonly` / `data-disabled`                | spec: read-only and disabled…    |
| `sanitizeValue` normalizes a tag                   | dropped: tokens come from the app (`insert`, Trigger Menu)              | none                             |

## Gaps

- Tags input maps to UI SDK's TokenInput: a free-text field holding tokens, not a list of tags.
  `max`, sanitizing and in-place editing have no UI SDK counterpart and are dropped.
- Suggestions are the app's `TriggerMenu`; the stories use the pre-bound one
  (`@celados/glaze/trigger-menu`, built after this batch), its rows drawn from `items`
  (2026-11-15, the closing round).
