---
type: Reference
title: Fluid port: input message and chat message
status: active
description: >
  The InputMessage composer and the ChatMessage transcript entry: FF's chat primitives,
  how framer's presence, layout and reorder became DOM attachments, and the beUI
  PromptInput they replace.
when: >
  Changing solid/input-message, solid/chat-message or the chat previews.
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-10-06T18:00:00+08:00 }
---

Source: `registry/default/{input-message,chat-message}.tsx`, their docs pages, the playground
(`lib/docs/playgrounds/input-message.tsx`) and the `QueuedStack` block (pinned revision in
`verification/fluid/upstream.json`).

# InputMessage

Restored 2026-11-22 on UI SDK (record: [components/input-message](../ui-sdk-migration/components/input-message.md));
the Flutter twin is `GlazeInputMessage` (`flutter/glaze/lib/src/components/input_message.dart`,
its controller `InputMessageController` in `lib/src/behavior/input_message.dart`).

- The field is UI SDK's Textarea (`autoResize` between CSS `min-height` / `max-height` of
  `rows * line + padding`, `submitShortcut="enter"`), history is `createInputHistory`, and the
  card is UI SDK's FileInputDropzone when it takes files (picker, drop, file paste in the
  field, `accept`, `maxFiles`; duplicates rejected by `validate`). The component holds the
  queue and its auto-dispatch, the send button's mode, the suggestions' virtual focus and the
  edge ring. Every callback runs before the write with UI SDK's details shape.
- Regions (files, queue, suggestions) are Collapsible panels: UI SDK owns presence, CSS runs
  the height on `--collapsible-panel-height` on the `moderate` spring (bounce 0, enter and
  exit alike); the suggestions exit is height only. A closing region keeps showing its last
  content until its panel leaves. A region open on the first paint is not animated.
- Tiles and queued rows pop in (opacity and scale on `fast`) and their siblings slide to new
  slots (`attachComposerItems`, `@celados/glaze/motion/input-message`); a removed item leaves at
  once. Queue reorder is a pointer drag on y (3px threshold, window listeners), the dragged row
  follows the pointer and the order is written each time its middle crosses a neighbour's;
  release springs it into the slot. Alt+Up/Down, Enter/F2, Delete as FF.
- The send glyph swap is CSS on `data-shown`: the leaving glyph fades and shrinks to 0.6 on the
  `fast` exit tween while the entering one grows in on the `fast` spring.
  Reduced motion keeps the fade.
- Suggestion rows ride `attachFluidHover` (`follow: 'data-highlighted'`), the field's
  `aria-activedescendant` points at the lit row.
- The edge ring is one `data-edge` (`drag` > `focus` > `hover`), recolouring the surface-2
  hairline in place. Size: textarea, rows and send glyph are `size.composer*` tokens; the send
  button is FF's icon-sm Button through the `button()` recipe (28px, 24px compact).

Glaze additions: `size`, `styles`; the field takes UI SDK's Textarea props (`ref` is the
textarea); value, files and queue may be uncontrolled; disabled follows the Glaze convention
(`aria-disabled`, `data-disabled`, 50%).

Differences from FF: slot buttons are the consumer's; a single tile or row has no exit
animation; an open region follows its content's height at once; the picker has no per-call
accept override; remove buttons carry no tooltip.

# ChatMessage

`src/motion/fluid/chat-message.ts` replays framer's entrance (opacity, y 8, scale 0.96 on
`moderate`) and `layout="position"` (earlier messages slide when one is appended or a reply
grows) against the DOM; the meta row reveals on hover and focus-within, always reserving its
height, and stays visible on touch.

# Docs stories

`Fluid/Input Message`: Playground (args = FF's playground controls), Basic, Uncontrolled,
Suggestions, History, Attachments, Streaming, Queued messages (the built-in rows), Left Slot
Only, Right Slot Only, Disabled, Compact, Rows, and Composed from the layers. The `QueuedStack`
docs block and the queued-to-sent morph are not restored.

# beUI

`PromptInput` (Solid and React) is removed: its consumers (the chat previews, the ChatApp
usage, the React agents example) use InputMessage, the model picker is a Menu in `rightSlot`.
`Message`, `MessageBubble` and `MessageScroller` stay for the later convergence of the FF chat
primitives and the agents pieces into one Chat UI module.
