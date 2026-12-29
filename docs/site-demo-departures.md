---
type: Report
title: Site demos that depart from FF's
description: >
  Every doc page with an `ff` slug, held against Fluid Functionalism's page (FF HEAD ec4f510)
  after demo batches A and B: the FF sections Glaze does not carry, the demos whose scenario
  differs and why, and the frame features FF has and Glaze's frame does not. Everything not
  listed shows FF's scenario, data and wording.
when: >
  Before porting another FF demo or playground to the site, before declaring a new oracle
  deviation for a demo page, or when asked why a Glaze doc page differs from FF's.
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-08T22:30:00+08:00 }
---

# Site demos that depart from FF's

How it was read: each page's section titles on both sides (`site/src/content/<slug>/page.ts`
against FF's `app/docs/<ff>/page.tsx`), each example's scenario and data against FF's demo, and
the oracle's declared deviations ([site/oracle/deviations.ts](../site/oracle/deviations.ts)), which
hold the measured differences with their reasons. This page is the list a person reads; the
oracle is the check. Glyphs (Lucide in FF's icon slots), art Glaze draws itself (card banners,
the chat attachment), Inter 4.1 against FF's 4.0, and the library's own measures are pixel
differences the oracle declares, not departures, and are left out here.

State: demo batch A (`248b7a8e`: accordion … date-picker) and batch B (`284ffc9d`: dialog, field,
fluid-hover, input, input-message, menu, motion, reveal, scrollbars, slider, surfaces, tabs,
thinking-steps, tooltip, typography) ported FF's demos; later library work (command rows, tabs,
filters and footer; calendar months and week numbers; combobox `hideSelected`; color-picker
removable trigger; dialog close button; separator label; thinking-steps statuses; select search)
closed the departures that needed a component. Batch A pages are compared section by section in
the oracle (`demo:<slug>` in `site/oracle/pairs.ts`); batch B pages on their first section
(`docPage` there).

## FF sections Glaze does not carry

| Page          | FF section                                       | Why                                                                                                                                                                                                       |
| ------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| banner        | Confirmation with the AI SDK ("Run searchDocs?") | Confirmation is a copy-in pattern ([Confirmation](../site/src/content/patterns/confirmation)), which an example cannot import; the Confirmation section links to it, and the AI SDK wiring is not ported. |
| input-message | Transcript                                       | FF's demo is its MessageScroller under the composer; Glaze's is the pattern `patterns/agents/message-scroller.tsx`, which an example cannot import.                                                       |
| input-message | With the AI SDK (`chat.tsx`)                     | A code listing in FF, not a demo; not ported. The `status` prop's row says `useChat`'s status passes straight through.                                                                                    |
| menu          | Create from the query                            | A Menu takes no text field (UI SDK's Menu sends a search to a popover); creating from the query is the Combobox page's section of that name, and Searchable menu sends the reader there.                  |
| typography    | Heading font (Inter / Geist Serif / Custom)      | Glaze has no heading-font setting; the oracle declares the missing first frame (`HEADING_FONT`).                                                                                                          |

## Demos whose scenario differs

| Page         | Section                               | FF                                                                                                                      | Glaze, and why                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| breadcrumb   | Dropdown on a step, Collapsed         | the step's menu opens on hover; Open on click is the variant                                                            | Glaze's Menu opens on click, so both open on click (UI SDK's Menu trigger has no hover opening).                                                                                                                                                               |
| breadcrumb   | Playground                            | an "Open menus on hover" switch                                                                                         | no hover switch (UI SDK's Menu trigger has no hover opening), so the panel has one row fewer.                                                                                                                                                                  |
| autocomplete | every frame                           | the list and the completion rest open until the pointer or focus enters the frame                                       | the frames rest closed, as an app's field does: the resting-open machinery is FF's site, not the component.                                                                                                                                                    |
| autocomplete | Inline completion                     | on by default: the rest of the best match drawn muted after the caret with a Tab cap; Tab takes it                      | UI SDK's `inlineComplete`, opt-in: the added text is selected in the input, End or → takes it (UI SDK's documented behavior, [fluid-sync](fluid-sync.md#sync-2026-12-18-0a430b9--80c6f1f)).                                                                    |
| autocomplete | Async search                          | `loading`: the search glass turns into a spinner, the list waits closed                                                 | UI SDK's `useAsyncOptions` (`items`, `status`, `filter={false}`); the root's `status` turns the glass into the loading glyph after 150ms, as FF's.                                                                                                             |
| autocomplete | Limit                                 | `limit={5}` and `AutocompleteStatus` counting what was left out                                                         | the example filters and slices to 5 itself with `filter={false}`: Glaze's Autocomplete has no `limit` or status line (filtering is UI SDK's), so no count line and no match marks.                                                                             |
| kbd          | Combo                                 | `keys={["Page Up"]}`, a literal cap                                                                                     | `keys="pageup"`, formatted by UI SDK's hint (⇞ on Apple platforms).                                                                                                                                                                                            |
| kbd          | On a dark surface                     | `KbdGroup tone="inverted"` composed into a primary Button                                                               | Button's `shortcut` prop, which draws the inverted caps on a primary button with Button's own spacing (12px trailing padding, FF's rule for a trailing shortcut), so the button is 2px narrower.                                                               |
| kbd          | Listen for it                         | `useKeyboardShortcut("mod+s", …, { scope: ref })`                                                                       | UI SDK's `useShortcut` with a named `scope` switched on while focus is inside the demo.                                                                                                                                                                        |
| number-input | every frame                           | NumberField: both steppers at the field's right end under one gliding fill; `steppers={false}`                          | NumberInput's parts composed as Control, Decrement, Increment: both steppers trail the value under one shared fill, as FF's; the States frame composes the group without the buttons (no `steppers` prop: the parts are UI SDK's).                             |
| toolbar      | every frame                           | `variant="outline"` (the default) frames the items; `label` is each icon button's tooltip, with `shortcut` caps in it   | the same frame; a glyph `ToolbarButton` is named by its `tooltip`, with `shortcut` caps in it; the toggles are Glaze's Toggle in a ToggleGroup (FF's ToolbarToggle) and carry no tooltip, so they are named by `aria-label`.                                   |
| calendar     | Playground                            | Orientation Auto / Horizontal / Vertical; a Get code button with preset codes                                           | Horizontal (wraps to a column on a narrow stage, FF's Auto) and Vertical; no Get code: Glaze has no registry presets, the Code tab is the code.                                                                                                                |
| card         | Playground                            | the sixth card "Drop-in registry"; a Get code button with preset codes                                                  | "Copy-in patterns" (Glaze ships no shadcn registry); no Get code, as on calendar. The third card says "density" for "primitive", as in Basic.                                                                                                                  |
| carousel     | Autoplay                              | dots and the autoplay pill                                                                                              | a `CarouselPlayToggle` beside the dots: UI SDK stops rotation once the user pages, and the toggle starts it again.                                                                                                                                             |
| command      | Dialog and trigger shortcut           | `CommandMenuDialog` opened by ⌘P                                                                                        | a Dialog around a Command, composed in the example: Glaze ships no command dialog part.                                                                                                                                                                        |
| command      | Playground                            | `CommandMenuDialog` with `shortcut` scoped to the preview; with Tabs and Filters on, the filters ride the tab row's end | a Dialog around the Command (as Dialog and trigger shortcut), its combo bound through UI SDK's `useShortcut` only while focus is inside the preview; the filters are a `CommandFilters` row under the tabs (`CommandTabs` takes no children).                  |
| card         | Basic, Separated tiles                | "Swap radius, icons, and primitive at runtime"                                                                          | "Swap radius, icons and density at runtime": Glaze has no primitive setting to swap.                                                                                                                                                                           |
| date-picker  | Date, Range with presets, Booked days | a trigger button ("Pick a date", "Pick dates", "Check in → check out") opens the panel                                  | a typed field with a calendar button (UI SDK's model, AGENTS.md: UI SDK's documented way is the answer); FF's labels are the placeholders.                                                                                                                     |
| date-picker  | Date and time                         | "Tue Dec 8 · 1h 45min": a date and two time comboboxes (start, duration)                                                | a date field and two Time Inputs, start and end (11:00 to 12:45): Glaze has no duration combobox.                                                                                                                                                              |
| date-picker  | Playground                            | Design (outline or ghost trigger), Time, Step, Clock, Orientation, Week numbers; the field opens on today               | Mode, Presets, Months, Days, Size, Clearable, Disabled. Glaze's field is UI SDK's typed field and holds a date only (no trigger design, no time slots), its panel lays months side by side with no week column; the field starts empty, as the Date section's. |
| menu         | Basic, Groups                         | the dropdown's panel inline on the page                                                                                 | the same rows, icons and groups in a [Listbox](../site/src/content/listbox): Glaze's `Menu` is always a popup.                                                                                                                                                 |
| surfaces     | The problem                           | a 600×640 canvas in a forced-dark frame, colors labelled with hand-placed arrows                                        | the dialog laid out to the stage's width with the three colors as a legend under it, in the same forced-dark frame (oracle: `PROBLEM_CANVAS`).                                                                                                                 |
| typography   | 5 rules                               | "5 styles for the whole site"                                                                                           | The rules: Glaze's scale has 6 roles (`display` … `caption`), so the list states Glaze's own type scale.                                                                                                                                                       |
| typography   | Spacing                               | "Space only goes above a block": a px table, default and compact                                                        | The table states `markdown.css`'s gaps: in `em`, collapsing, the last block with no space below (what keeps streamed text still in Glaze).                                                                                                                     |

The library side of FF 80c6f1f (`ff/head-components`: Toolbar's frame, tooltips and `shortcut`,
NumberInput's trailing steppers, Autocomplete's loading glyph, Kbd's caps) is merged and the
examples use it; the rows above are what stays different by decision.

## Frame features FF has and Glaze's frame does not

The frame takes `replay`, `expandable`, `stage`, `hideHeader` (Reveal, Typography), `theme:
'dark'` (FF's DarkPreview: the Surfaces frames render in Glaze's dark theme bundle with the
reader's accent, gray, radius and size) and a section `playground`. What it still lacks, declared
in the oracle:

- **Scripted cursors**: FF's Glide frame has a play/pause button that runs fake cursors through
  Fluid Hover's Blink or glide; Glaze ports the demo, not the cursors (`GLIDE_PLAYBACK`).

Glaze adds a Copy code button to the Code tab (`COPY_CODE`) and lays a multi-element example 12px
apart (`STAGE_GAP`).

FF's ComponentPreview `caption` (a line under the frame) is not used on these pages (FF sets it
only on sidebar); what reads as a caption on FF is the paragraph above the frame, which is the
section's `text` here.

## Sections organised differently

Same content, other section boundaries: fluid-hover Use when and Skip when are one section;
scrollbars Examples is Horizontal and Double overflow; surfaces The solution is Substrate,
Elevated, Move through levels and Nested corners, and Examples is Invite dialog and Color picker;
typography 5 tweaks gives each tweak a section; tabs writes "With icons", "Active label".

## Glaze-only sections (not departures)

accordion Controlled; autocomplete Search, Controlled with a trigger; badge Sizes, On a link; banner Dismiss; breadcrumb Compact; button Sizes,
Color, Links, Inverse; calendar Weekdays only, Multiple, Sizes and weeks, Language; carousel
Slides per view, Controller; chat-message New messages; checkbox Labeled rows, Group, Select all;
color-picker A swatch row with a custom color, Alpha and formats; combobox Groups; command Long
lists, Controlled; date-picker Invalid, Disabled and read-only; dialog Scrolling content,
Controlled, One dialog many triggers; field Errors from the app, Icons, Suffix and actions,
Success and reserved lines; input Sizes and shapes, Textarea; menu Context menu, From data, One
menu for many triggers; number-input Invalid and read-only, Locale, Scrub handles; motion Reduced motion, Weight without reflow, Retune a tier; radio
Disabled, Forms, Color; select Multiple, Search, In a field, Icon-only trigger; sizes Custom rows;
switch Color; table Compact; tabs Underline, Vertical; toolbar Surface, Fields; thinking-indicator Text only, Your words,
Sizes; typography An app's own ladder.

FF pages whose Glaze counterpart is a pattern (code-block, data-table, confirmation, queued
stack) are patterns pages and are not held to FF's section list.
