---
type: Reference
title: Fluid port: ask user questions
status: active
description: >
  The AskUserQuestions primitive: FF's stepped question card on Glaze's fluid list
  attachments, replacing the beUI ApprovalCard.
when: >
  Changing solid/ask-user-questions or a flow that asks the
  user for a choice or a verdict.
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-10-06T12:00:00+08:00 }
---

Source: `registry/default/ask-user-questions.tsx`, its docs page, playground and preset options
(pinned revision in `verification/fluid/upstream.json`).

- API as FF's: `AskUserQuestions` with `questions`, `currentIndex` / `defaultCurrentIndex`,
  `answers` / `defaultAnswers`, `onComplete`, `onSkip`, `skipLabel`, `size`; `AskUserQuestion`,
  `AskUserOption`, `AskUserAnswer`. `AskUserAnswers` (the record) is a Glaze type name, and the
  root takes `styles` and `class`. The types and the answer transitions are plain
  functions in `src/utils/ask-user-questions.ts`.
- The DOM half is `src/motion/fluid/ask-user-questions.ts`: the rows container is the shared
  fluid list (`attachFluidGroup`: hover highlight, selected backgrounds merging across runs,
  one focus ring), with FF's own keys on top (arrows, Home and End walk the rows and the text
  field, Left goes back, Right skips); the card's 1-9 and ⌘/⌃+Enter shortcuts with FF's
  one-instance-answers rule; the question region springs to its content's height on the
  `slow` tier; the textarea grows with its content; the validation message fades in. The
  footer buttons and the submit arrow pop in and out through `attachFluidChips`.
- Additions to the shared motion modules (all optional, defaults unchanged): `attachFluidGroup`
  takes `radius` (selected backgrounds round like a single row while still merging),
  `noRing`, `onFocusChange`, a `hintClass` field hint and returns `setActive` and `pointAt`;
  `createRingLayer` takes `outset` and `fadeIn`; `attachFluidChips` takes a `pop` pose
  (scale, fade, spring exit); `createFluidHover` gains `pointAt`.
- Layers paint as FF's: field hint, hover highlight, selected backgrounds above the highlight
  (z-index 0, 1, 2), rows at 10, ring at 20.
- Sizes are `size.ask*` tokens, with the compact values FF branches on; FF's `sm:` is a 640px
  media query. The footer buttons are compact Buttons at every size, as FF's `size="sm"`.
- One FF quirk is reproduced on purpose: an option row's submit arrow is 14px at every size
  while the other row's steps down. Text follows FF's type scale (body 13/20 rows and textareas,
  title 16/22 semibold, caption 12/16 errors and descriptions); the textareas are 16px on touch
  with `py-px -my-px` (FF `fieldTouchClass`).
- The question's rows are recreated per question (as FF's `key`); a pointer resting where the
  next question's rows appear lights the row there (the browser sends no move event for it).

Differences from FF:

- FF hosts a hidden Base UI Radio/Checkbox per row (aria-hidden, out of the tab order) only to
  feed its group; the visible row carries the role, so Glaze renders the rows without them and
  without Ark's radio group (whose arrow keys would fight FF's). The row is the radio or
  checkbox; no form value is exposed, as in FF.
- FF's `Field` wiring becomes plain attributes: `aria-invalid` and `aria-describedby` on the
  free-text textarea, the message is `role="alert"`.
- A `freeText` question ignores digit shortcuts for its (ignored) options.
- The docs page's Replay button is page chrome and is not a story control.

The beUI `ApprovalCard` is gone: a question step is a question with options (`value`/`label` →
`id`/`title`, `multiple` → `multiSelect`, `allowCustom` → `allowOther`), `onSubmit` →
`onComplete`, and a review is one question (Approve, Reject, and an `allowOther` row for the
changes). It had a submitting/answered lifecycle and a result line; render those yourself when
`onComplete` fires. The `ApprovalDecision` story shows the verdict form. `ToolApproval` (a
tool call's parameters) is a different job and stays.
