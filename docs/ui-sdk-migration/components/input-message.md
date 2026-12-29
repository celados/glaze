# InputMessage on UI SDK

> 2026-11-22: restored after the Ark/Zag remains were deleted (`0b602f58`), on UI SDK's layer.
> Design notes: [fluid-port/input-message](../../fluid-port/input-message.md). The look is
> `src/stylex/input-message.ts` (`inputMessageStyle()`), the motion
> `src/motion/fluid/input-message.ts` (`attachComposerItems`), and
> `stories/fluid/input-message-composed.tsx` builds a composer from the public layers.

| Field        | Value                                                                                  |
| ------------ | -------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/textarea` (0.1.0-beta.13), through `src/primitives/input-message.ts`    |
| Composes     | FileInput (the card is the drop zone), Collapsible (the regions), `createInputHistory` |
| Styled file  | `src/components/input-message.tsx`                                                     |
| Style file   | `src/styles/input-message.stylex.ts`                                                   |

## Shape

```tsx
<InputMessage
	value={draft()}
	onValueChange={(next, details) => setDraft(next)} // UI SDK's Textarea, verbatim
	onSend={({ text, files }, details) => send(text, files)} // then the composer empties
	status={running() ? 'streaming' : 'idle'}
	onStop={() => stop()}
	queue={queue()}
	onQueueChange={(next, details) => setQueue(next)}
	files={files()}
	onFilesChange={(next, details) => setFiles(next)}
	history={sent()}
	placeholderSuggestion="Why is every other input box so stiff?"
	suggestions={prompts}
	leftSlot={({ openFilePicker }) => <AttachButton onClick={openFilePicker} />}
/>
```

- Props are UI SDK's Textarea props verbatim, on the `<textarea>` (native attributes, `class`,
  `style`, `ref`, `controller`), plus the composer's own; `styles` goes on the card.
- Every callback runs before the write with UI SDK's details shape (`reason`, `event`,
  `source`, `cancel()`). Text changes are the Textarea's (`input-change`, `imperative` for a
  history recall, a suggestion fill, a queue edit and the clear after a send); files are
  FileInput's (`picker`, `drop`, `paste`, `remove-press`); the queue's reasons are `enqueue`,
  `edit`, `remove-press`, `move-key`, `drag`, `dispatch`, `steer`; `onSend` reports `submit-key`,
  `send-press`, `queue-dispatch` (with `queuedId`) or `steer`, and `cancel()` keeps the draft.
- **Steer** (Glaze's own; neither UI SDK nor FF has it): `steer` with `status` `streaming` makes
  Cmd/Ctrl+Enter send the draft now (`onSend` reason `steer`, the composer clears on commit, a
  `cancel()` keeps the draft) and gives each queued row a Send now button (`steerLabel`) that sends
  the row (`onSend` reason `steer` with its `queuedId`; on commit `onQueueChange` reason `steer`
  removes it, on cancel nothing changes). Plain Enter still queues. `apiRef` hands the app
  `{ steer(id) }` for its own queue view.
- Value, files and queue are each controlled or uncontrolled (`defaultValue`, `defaultFiles`,
  `defaultQueue`).

## Scenarios

| Inheritance scenario                                                 | Where                                                                                                            |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| typing enables send, Enter sends and clears, Shift+Enter breaks      | spec, contract                                                                                                   |
| the textarea grows with its lines up to maxRows and then scrolls     | spec (Rows story)                                                                                                |
| the ghost placeholder shows a Tab keycap and Tab fills it            | spec                                                                                                             |
| suggested prompts: arrows move a highlight, focus stays, Enter fills | spec, contract                                                                                                   |
| history: ArrowUp recalls, ArrowDown restores the draft               | spec, contract                                                                                                   |
| attachments: picker, unaccepted and duplicate dropped, tile removes  | spec                                                                                                             |
| streaming: queue enqueue / edit / delete / move / reorder / dispatch | spec                                                                                                             |
| the send button is Stop with an empty draft while streaming          | spec, contract                                                                                                   |
| disabled: the textarea, send and drops are off                       | spec, contract                                                                                                   |
| the playground args switch slots, rows and the queue wiring          | spec                                                                                                             |
| the click-to-focus fix (`dc6232dd`: the composer holds its textarea) | spec ("a canceled onSend keeps the draft…")                                                                      |
| `QueuedStack` docs block                                             | restored as the pattern `patterns/agents/queued-stack.tsx` (spec `queued-stack.spec.ts`, Send now via `onSteer`) |
| the queued-to-sent morph (`morphLayoutId`)                           | dropped: not carried over to the pattern                                                                         |
| steer: Cmd/Ctrl+Enter, a row's Send now, cancel keeps both           | spec (Steer story)                                                                                               |
| a file pasted into the field is attached                             | spec                                                                                                             |
| the `data-im-*` presence bookkeeping                                 | dropped: mechanism; UI SDK's Collapsible owns presence                                                           |

## Gaps

- A single tile or queued row leaves at once (its siblings slide into the gap); FF pops it out.
  The regions themselves animate in and out. A per-item exit needs presence for list items,
  which no UI SDK primitive offers (see [exit hook](../upstream/exit-hook.issue.md)).
- A region open on the first paint does not animate, and an open region follows its content's
  height at once (UI SDK writes `auto`), where FF springs to each new measured height.
- `openFilePicker(acceptOverride)` is gone: UI SDK's FileInput controller opens the picker with
  the component's `accept`.
- The tile and row remove buttons have no tooltip; they are named "Remove …" (UI SDK names the
  tile's and keeps it out of the Tab order).
- The component reads its controlled `value` in its body (send mode, suggestions, history), so a
  pending `value` is read outside UI SDK's root scope; the pending-values pair covers it.
