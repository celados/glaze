---
type: Reference
title: 'Fluid port: menu rows (shortcuts, tone, checkbox and radio, descriptions)'
status: active
description: >
  Glaze additions to the FF dropdown rows: shortcut caps,
  the destructive tone, checkbox and radio rows that mix with actions in one menu, and a
  secondary description line.
when: >
  Changing MenuItem, MenuCheckboxItem, MenuRadioItemGroup or MenuRadioItem, or reviewing
  the Shortcuts and CheckboxAndRadio stories of Fluid/Dropdown and Fluid/Context menu, or
  Fluid/Dropdown's Descriptions.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T20:00:00+08:00 }
---

FF's dropdown (`registry/radix/dropdown.tsx`) has none of these; each is derived from the
nearest FF part and lives in `src/components/menu.tsx` on the
same recipe (`src/styles/dropdown.stylex.ts`). They work the same in the context menu.

- **Shortcut** (`MenuItem shortcut`, every row kind). The caps are FF CommandMenuShortcut's
  (`registry/default/command-menu.tsx`: `bg-hover`, muted text, 5px radius, 20/16px by density)
  and its syntax and formatter (`src/utils/command-menu.ts`: `mod+shift+p` or `⌘P`, ⌘ on a Mac and
  words elsewhere). They sit between the label and the tick. The `<kbd>` is `aria-hidden`; the row
  announces the combo as `aria-keyshortcuts` (`ariaKeyShortcut`). A hint only: the app binds keys.
- **Destructive tone** (`tone="destructive"`). FF's error ink (`danger.text`) on the label
  and glyph at rest and lit, so weight and stroke stay the hover cue; the gliding highlight takes
  the destructive tint (`danger.soft`) FF's error states use (`menuToneVars.highlight`, re-pointed on the list
  while a destructive row is lit, with an 80ms color fade as the overlay moves).
- **Checkbox and radio rows** (`MenuCheckboxItem`, `MenuRadioItemGroup` + `MenuRadioItem`, on Ark's
  `Menu.CheckboxItem` / `RadioItemGroup` / `RadioItem`). They are FF's own multiple- and
  single-choice rows (tick, semibold label, `colors.active` background), placed among actions.
  Checkbox rows stay open on activation like FF's multiple mode; radio rows close like its single
  mode (Ark's `closeOnSelect`, on the row or the root, overrides both). Their checked backgrounds go through the multiple-selection
  layer, so neighbours merge as in FF, but only within a group: a separator, a label or another
  group starts a new run (`breaks` on the selection; FF's own `checkedIndex`/`checkedIndices`
  modes pass none and merge by index alone, unchanged).
- **Description** (`description`, every row kind). A second line under the
  label, matching CommandMenuItem's description (`src/styles/command-menu.stylex.ts`): the label's
  size, `colors.mutedForeground` at 60% at rest and full muted when the row is lit. It is one
  line and ellipsizes, as CommandMenuItem's description does (`nowrap`, `text-overflow`). The row grows from the control height
  (`rowDescribed`: `min-height` control, block padding a quarter of it); glyph, caps and tick stay
  centred as in the command menu. The accessible name stays the label (`aria-label`, Ark's
  `valueText` for typeahead); the description is the row's `aria-describedby`. A row without one
  renders exactly as before.
- **Single-line labels** (`clip` in `src/styles/dropdown.stylex.ts`). FF's rows relied on short
  labels; Glaze labels are `nowrap` and ellipsize only when the label alone exceeds the row. The
  ghost and visible copies both clip, with block padding and an equal negative margin so
  `text-box-trim` does not shave descenders.
- **Hint** (`hint`, every row kind including `MenuSubTrigger`). Trailing muted
  text for a value ("Language · English"), not in FF. `shortcut` stays kbd semantics. With a hint
  the text cell sizes to its label (`textHinted`, no grow), so the label never yields; the hint slot
  (`hintSlot`) is a `flex: 1 1 0` inline-size container that takes the rest. Its negative margin
  and padding cancel the row gap, so a slot with no room costs the label nothing. The text ellipsizes
  inside the slot, and `@container (width < 3ch)` hides it: no JS measuring. It sits before the
  caps and the tick. The accessible name stays the label; the hint is in `aria-describedby`
  (after the description), which still resolves while the hint is `display: none`; `title` is the
  full text. Semantics: `tests/storybook/menu.spec.ts`;
  stories `Hints` and `HintsNarrow` on `Fluid/Dropdown`.
- Rows are addressed by `index` as before; a radio group maps its string values onto them.

Review: Storybook `Fluid/Dropdown` and `Fluid/Context menu`, stories `Shortcuts` and
`CheckboxAndRadio`, and `Descriptions` on `Fluid/Dropdown` (story-only scenes,
`stories/fluid/menu-cases.tsx`); Compare shows FF's dropdown. Semantics: `tests/storybook/menu.spec.ts`.

Inside Storybook's preview iframe, focus lands on `<body>` after a keyboard pick for every menu
story (the plain dropdown too); the Explorer fixture returns it to the trigger
(`verification/fluid/semantics.ts`). The Storybook spec does not assert focus return.
