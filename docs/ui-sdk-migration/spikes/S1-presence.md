# S1: Can fluid motion own enter and exit on a ui-sdk popup?

Spike S1 of the [migration plan](../plan.md#56-spikes). Throwaway branch `spike/s1-presence`,
`@ui-sdk/core` and `@ui-sdk/solid` `0.1.0-beta.1`, `solid-js` / `@solidjs/web` `2.0.0-rc.21`,
`motion` 14.6.0, Playwright Chrome for Testing (`channel: 'chromium'`), 2026-11-13.

## Verdict

**Yes, without upstream changes. The exit must be visible to core at the moment it closes.**
The straight port of `attachFluidPopupState`, a MutationObserver on `data-open`, is cut in
every case: the node is removed or hidden 1.6–2.3 ms after the close, and 0 exit frames
paint. This holds at 1×, 5× and reduced motion, for Popover, Menu and submenu, in both
mounting modes, in both runs. The cause is ordering, not WAAPI vs JS. Core's `animateOut`
snapshots `getAnimations({ subtree: true })` synchronously in the closing task. An observer
or a Solid effect starts the tween a microtask later, and with no animations core finishes
at once. Its CSS-duration timeout only applies when the snapshot is non-empty.

Against the options in the brief, cheapest first:

1. **Works as is: no.**
2. **Exits expressed as WAAPI: necessary, not sufficient.** `motion` 14 already runs the
   popup tween as WAAPI. Opacity is one animation, the independent `y` + `scaleY` are
   combined into one `transform` animation, and springs become `linear()` easing, so
   springs survive. Starting `hide()` synchronously in the root's `onOpenChange(false)`
   makes core wait: final frame reached, all scenarios pass. It covers Escape, outside
   press, item press, the submenu's `parent-close` cascade and `controller.close()`. It
   **does not cover a controlled `open` prop set to false by the app**: no `onOpenChange`
   fires, and the exit is cut (0 ms, reproduced twice). Not acceptable as the only
   mechanism.
3. **`keepMounted` plus X: `keepMounted` adds nothing; X alone is the answer.** With
   `keepMounted`, core sets `hidden` and calls `hidePopover()` exactly when it would have
   unmounted, so motion cannot drive visibility from state. The X that works is a **CSS
   sentinel**: a registered custom property that transitions on `[data-ending-style]` for
   the exit's duration. Core sees a `CSSTransition` in its snapshot and holds the node.
   Measured: every close path, controlled prop included, holds until the tween ends, with
   the final frame painted, in both mounting modes. This is the pattern Glaze already uses
   with Ark's presence (a sentinel CSS animation).
4. **Upstream hook: optional, not blocking.** It would retire the sentinel. The API to ask
   for is [below](#upstream-ask).
5. **Not workable: no.** The S1 stop condition is not triggered.

**Recommendation:** keep the attribute observer, retargeted to `data-open`, and add the CSS
sentinel per popup content, sized from the same `motion` exit token the tween resolves. This
is the cheapest option and covers every close path measured. File the upstream hook as a
cleanup. Do not use `onOpenChange` as the mechanism.

## Evidence

Everything below comes from `tests/spike/s1-presence.spec.ts` driving the `Spike/S1 Presence`
stories (`stories/spike/`). Raw per-test numbers are in
`S1-presence.results.json`, keyed `<scenario> run<1|2>#0`. Run 1
used a manually started Storybook (`GLAZE_REMOTE=true`); run 2 used the repo's standard config,
which starts its own server. Ranges cover both runs.

**Variants.** "observer": the original's shape, a MutationObserver on `data-open` and
`data-closed` calling `show()` / `hide()`. "onOpenChange": the observer, plus the root's
(and `MenuSub`'s) `onOpenChange(false)` calling `hide()` synchronously. "sentinel": the
observer, plus
`@property --s1-exit { syntax: '<number>'; inherits: false; initial-value: 0 }` and
`[data-s1-sentinel][data-ending-style] { --s1-exit: 1; transition: --s1-exit var(--s1-exit-ms) linear }`,
where `--s1-exit-ms` is the resolved exit duration. Mounting is either default (content
unmounted when closed) or `keepMounted`. `x5` stretches the enter spring and exit tween 5×
(800 ms / 600 ms), so a cut or a hold cannot be frame luck.

**How it is measured.** A frame sampler in the page takes one sample per frame, in a task
posted from `requestAnimationFrame`, i.e. after the frame's rAF callbacks and paint. Each
sample records `data-*` and `hidden`, `inert`, `:popover-open`, computed `display`,
`opacity` and `transform`, and `getAnimations()`. A MutationObserver records attribute
set/unset (via `oldValue`) and node removal times. All are relative to the `onOpenChange`
log entry, or for a controlled close to `data-open` being removed. "Final frame reached"
means the last painted frame before removal or `hidden` has opacity ≤ 0.02 and scaleY
within 0.003 of 0.96.

### Exit: does core wait for the tween?

| Component | Mounting     | Exit hook    | Scale   | Intended | Close → gone (ms) | Gone by | Painted exit frames | Final frame | onOpenChangeComplete (ms) |
| --------- | ------------ | ------------ | ------- | -------- | ----------------- | ------- | ------------------- | ----------- | ------------------------- |
| popover   | default      | observer     | x1      | 120      | 1.9               | removed | 0                   | 0/2         | 0.3–0.4                   |
| popover   | default      | observer     | x5      | 600      | 1.9–2             | removed | 0                   | 0/2         | 0.4                       |
| popover   | default      | observer     | reduced | 120      | 1.7–1.9           | removed | 0                   | 0/2         | 0.4                       |
| popover   | default      | onOpenChange | x1      | 120      | 124.2–135.3       | removed | 7–8                 | 1/2         | 123.4–134.4               |
| popover   | default      | onOpenChange | x5      | 600      | 611.8–618.1       | removed | 36–37               | 2/2         | 610.9–617.2               |
| popover   | default      | onOpenChange | reduced | 120      | 127.2–134.6       | removed | 7                   | 2/2         | 126.3–133.7               |
| popover   | default      | sentinel     | x1      | 120      | 136.3–150.8       | removed | 8                   | 2/2         | 135.5–149.9               |
| popover   | default      | sentinel     | x5      | 600      | 611.3–624.7       | removed | 36–37               | 2/2         | 610.5–623.8               |
| popover   | default      | sentinel     | reduced | 120      | 141.5–142.9       | removed | 8                   | 2/2         | 140.4–142                 |
| popover   | keep-mounted | observer     | x1      | 120      | 1.8–2.1           | hidden  | 0                   | 0/2         | 0.3–0.4                   |
| popover   | keep-mounted | observer     | x5      | 600      | 1.9–2             | hidden  | 0                   | 0/2         | 0.4–0.5                   |
| popover   | keep-mounted | observer     | reduced | 120      | 1.7–2             | hidden  | 0                   | 0/2         | 0.4                       |
| popover   | keep-mounted | onOpenChange | x1      | 120      | 129.1–134.3       | hidden  | 7–8                 | 2/2         | 128.3–133.5               |
| popover   | keep-mounted | onOpenChange | x5      | 600      | 605.2–616.3       | hidden  | 36                  | 2/2         | 604.5–615.5               |
| popover   | keep-mounted | onOpenChange | reduced | 120      | 133.1–134.7       | hidden  | 7–8                 | 2/2         | 132.3–133.9               |
| popover   | keep-mounted | sentinel     | x1      | 120      | 136.5–143         | hidden  | 8                   | 2/2         | 135.7–142.3               |
| popover   | keep-mounted | sentinel     | x5      | 600      | 608.1–631.1       | hidden  | 36–37               | 2/2         | 607.3–630.3               |
| popover   | keep-mounted | sentinel     | reduced | 120      | 142.4–146         | hidden  | 8                   | 2/2         | 141.7–145.3               |
| menu      | default      | observer     | x1      | 120      | 2.2               | removed | 0                   | 0/2         | 0.4                       |
| menu      | default      | observer     | x5      | 600      | 2.1–2.3           | removed | 0                   | 0/2         | 0.4–0.5                   |
| menu      | default      | observer     | reduced | 120      | 1.7–2             | removed | 0                   | 0/2         | 0.3–0.5                   |
| menu      | default      | onOpenChange | x1      | 120      | 127.2–136.2       | removed | 7–8                 | 2/2         | 126.1–135.3               |
| menu      | default      | onOpenChange | x5      | 600      | 602.2–617.2       | removed | 36                  | 2/2         | 601.3–616.3               |
| menu      | default      | onOpenChange | reduced | 120      | 133–134           | removed | 7                   | 2/2         | 132–133.1                 |
| menu      | default      | sentinel     | x1      | 120      | 147.8–151         | removed | 8–9                 | 2/2         | 146.9–150                 |
| menu      | default      | sentinel     | x5      | 600      | 601–630           | removed | 36–37               | 2/2         | 600.1–629                 |
| menu      | default      | sentinel     | reduced | 120      | 136.1–145.4       | removed | 8                   | 2/2         | 135.2–144.5               |
| menu      | keep-mounted | observer     | x1      | 120      | 2                 | hidden  | 0                   | 0/2         | 0.4                       |
| menu      | keep-mounted | observer     | x5      | 600      | 2.1–2.3           | hidden  | 0                   | 0/2         | 0.4–0.5                   |
| menu      | keep-mounted | observer     | reduced | 120      | 1.6–1.8           | hidden  | 0                   | 0/2         | 0.3–0.4                   |
| menu      | keep-mounted | onOpenChange | x1      | 120      | 123.4–132.6       | hidden  | 7                   | 1/2         | 122.6–131.7               |
| menu      | keep-mounted | onOpenChange | x5      | 600      | 609.9–612.6       | hidden  | 36                  | 2/2         | 608.8–611.6               |
| menu      | keep-mounted | onOpenChange | reduced | 120      | 134–135.1         | hidden  | 7–8                 | 2/2         | 133.2–134.2               |
| menu      | keep-mounted | sentinel     | x1      | 120      | 137.4–138.3       | hidden  | 8                   | 2/2         | 136.7–137.5               |
| menu      | keep-mounted | sentinel     | x5      | 600      | 608.7–620.8       | hidden  | 36–37               | 2/2         | 607.9–620.1               |
| menu      | keep-mounted | sentinel     | reduced | 120      | 138.2–143.5       | hidden  | 8                   | 2/2         | 137.4–142.7               |

**Why the observer is cut (mechanism, not timing).** `@ui-sdk/core`
`foundation/motion/presence.js` was read because the docs do not state when the snapshot is
taken. `animateOut` sets `data-ending-style` and `inert`, then `whenFinished` calls
`el.getAnimations({ subtree: true })` once, synchronously. With an empty list it finishes
immediately (`measured(finish)`); the `max(longest CSS, remaining) + 50` ms timer is only
armed when the list is non-empty. With a non-empty list it awaits
`Promise.allSettled(animations.map(a => a.finished))`. The MutationObserver callback is a
microtask after that task, so by spec it can never be in the snapshot. In the hide log,
`data-ending-style` is already gone when `hide()` runs, in every observer sample.

**The two 1/2 rows (onOpenChange, 1×).** In run 1 the last painted frame was opacity
0.025–0.027, scaleY 0.961: one frame before the end. In run 2 the same rows reached the
final frame. The cause is visible in the snapshot. `motion` creates the opacity WAAPI
animation synchronously, but the independent-transform animation only on its next frame, so
core awaits opacity alone and can release in the frame opacity finishes. This is a ≤1-frame,
timing-dependent effect, not reproduced twice, so it is not claimed as a defect. The
sentinel rows are unaffected (16/16).

**`onOpenChangeComplete`.** For a held exit it fires 0.6–1.1 ms before the node is removed
or hidden, i.e. at the tween's end. For the observer it fires 0.3–0.5 ms after the close,
before the tween has started, so it is useless as a "closed" signal. On enter it fires
0.0–0.3 ms before `motion`'s `finished` in all 72 samples. Core does await the enter tween:
`animateIn` takes its snapshot after a rAF plus a timeout, by which time both WAAPI
animations exist.

### Which `motion` animations are WAAPI

From the `motion classification` test: each case was `animate(div, …)`, then
`getAnimations()` was read synchronously and again 2 frames later. Identical in both runs.

| `animate()` call                                         | WAAPI at call time | WAAPI 2 frames later           | Easing seen              |
| -------------------------------------------------------- | ------------------ | ------------------------------ | ------------------------ |
| `opacity: [0, 1]` tween / spring                         | yes                | yes                            | `ease-out` / `linear(…)` |
| `opacity: 0` (no `from`, first animation on the element) | no                 | yes                            | `ease-out`               |
| `y` + `scaleY` tween / spring (the popup pose)           | no                 | yes, one `transform` animation | `ease-out` / `linear(…)` |
| `y` spring, bounce 0.12 (slow tier)                      | no                 | yes                            | `linear(…)`              |
| `x`, `scale`                                             | no                 | yes (`transform`)              | `ease-out`               |
| `transform: [string, string]`                            | yes                | yes                            | `ease-out`               |
| `backgroundColor`, `clipPath`                            | yes                | yes                            | `ease-out`               |
| `width`, `height`, `left` (px), a CSS variable           | no                 | **never** (JS-driven)          | –                        |

In the popup itself, `hide()` saw `["opacity"]` synchronously (the opacity animation already
existed on the element). The enter's first painted frame always carried
`Animation:opacity:linear(` and `Animation:transform:linear(`. Springs survive as WAAPI
`linear()` easing. Independent transforms are WAAPI too, but start a frame late.
Dimensions, offsets and CSS variables are JS-driven and invisible to core in any variant;
`panel.ts`'s motion-value transforms are this kind too.

### Enter: first frame and flash

| Scale   | Samples | `show()` after open (ms) | First painted frame (ms) | First frame has `data-starting-style` | First frame opacity | Frames painted before `show()` | Opacity dips | `data-starting-style` held (ms) |
| ------- | ------- | ------------------------ | ------------------------ | ------------------------------------- | ------------------- | ------------------------------ | ------------ | ------------------------------- |
| x1      | 24      | 1.9–5.6                  | 3.3–15.9                 | 24/24                                 | 0–0.167             | 0                              | 0            | 2–14.3                          |
| x5      | 24      | 1.8–6                    | 5.5–15.1                 | 24/24                                 | 0–0.009             | 0                              | 0            | 2.4–14                          |
| reduced | 24      | 1.9–5.8                  | 3.4–15.9                 | 24/24                                 | 0–0.167             | 0                              | 0            | 1.8–14.5                        |

The attachment runs in the `motion()` ref effect after Solid's commit and writes its from-pose
inline before the first paint. There is no flash: 0 frames painted before `show()`, and opacity
only rises. The 1× first-frame opacity of up to 0.167 is the spring's own progress at first
paint, not a flash. Under reduced motion scaleY is already 1, matching the original. Core holds
`data-starting-style` for one frame (rAF, then timeout), which is "usable" but unneeded: a JS
tween supplies its own first frame. It only matters to CSS-driven parts.

### Interruptions, focus, Escape (x5)

Close during enter: Escape 4 frames into the 800 ms enter. Reopen during exit: trigger
pressed 6 frames into the 600 ms exit. Focus: open with Enter on the trigger, Escape, read
`document.activeElement` 3 frames later, press Escape again, read again.

| Component | Mounting     | Hook         | Close-during-enter: gone (ms) | final frame | settled clean¹ | At reopen                 | Re-enter first opacity | Dips | Frames with 2 opacity animations | Stray `exited` | Focus during exit | Content during exit has `data-ending-style` | `onOpenChange` count after close |
| --------- | ------------ | ------------ | ----------------------------- | ----------- | -------------- | ------------------------- | ---------------------- | ---- | -------------------------------- | -------------- | ----------------- | ------------------------------------------- | -------------------------------- |
| popover   | default      | observer     | 3.2–3.5                       | 0/2         | yes            | node gone                 | 0–0.005                | 0    | 0                                | 0              | trigger           | (removed)                                   | 1                                |
| popover   | default      | onOpenChange | 604.6–610.7                   | 2/2         | yes            | same node, inert + ending | 0.637–0.66             | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| popover   | default      | sentinel     | 606.5–626                     | 2/2         | yes            | same node, inert + ending | 0.598–0.665            | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| popover   | keep-mounted | observer     | 3.2                           | 0/2         | yes            | already hidden            | 0.547–0.624²           | 0    | 0                                | 0              | trigger           | no (hidden)                                 | 1                                |
| popover   | keep-mounted | onOpenChange | 613.3–613.6                   | 2/2         | yes            | same node, inert + ending | 0.636–0.653            | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| popover   | keep-mounted | sentinel     | 611.8–623.3                   | 2/2         | yes            | same node, inert + ending | 0.617–0.642            | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| menu      | default      | observer     | 3.3–4                         | 0/2         | yes            | node gone                 | 0.001–0.005            | 0    | 0                                | 0              | trigger           | (removed)                                   | 1                                |
| menu      | default      | onOpenChange | 606.5–613                     | 2/2         | yes            | same node, inert + ending | 0.615–0.65             | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| menu      | default      | sentinel     | 602.3–614                     | 2/2         | yes            | same node, inert + ending | 0.62–0.639             | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| menu      | keep-mounted | observer     | 3.4–3.5                       | 0/2         | yes            | already hidden            | 0.362–0.639²           | 0    | 0                                | 0              | trigger           | no (hidden)                                 | 1                                |
| menu      | keep-mounted | onOpenChange | 607.1–609.5                   | 2/2         | yes            | same node, inert + ending | 0.239–0.581            | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |
| menu      | keep-mounted | sentinel     | 614–627                       | 2/2         | yes            | same node, inert + ending | 0.543–0.68             | 0    | 0                                | 0              | trigger           | yes                                         | 1                                |

¹ After settling: no `inert`, no `data-ending-style`, and `hidden` when kept mounted. The test
asserts it, and that a reopen then settles at opacity 1, scaleY 1, `inert` false. All 24 runs
passed. For reopen-during-exit, every run settled at count 1, open, not `inert`, no
`data-ending-style`, not `hidden`, opacity 1, `transform: none` (asserted).

² An artifact of the cut exit with `keepMounted`. Core hid the node at ~2 ms, but the
spike's exit tween kept running on the hidden node. A reopen resumes from that mid value, so
the popup pops in at 36–64 % opacity. Held exits re-enter from the visible current pose, so
0.24–0.68 there is correct continuity.

Close during enter, observer: core's snapshot did contain the running enter animations. But
`hide()` stops them, a cancelled animation's `finished` rejects, and `allSettled` resolves,
so core unmounts at ~3 ms. A held variant replaces that with its own wait: `onOpenChange`
starts the exit before the snapshot, and the sentinel's transition is in the snapshot.

Focus: focus is on the trigger 3 frames after Escape while the content is still painted
with `data-ending-style` and `inert`, in all 12 configurations and both runs. A second
Escape during the exit fires no `onOpenChange` and leaves focus on the trigger. Submenu:
ArrowLeft returns focus to the submenu trigger, and an item press in the submenu returns it
to the menu trigger, in all 6 configurations and both runs.

### Submenu and cascade (x5)

| Mounting     | Hook         | Submenu ArrowLeft (`escape-key`) | Root on item press (`item-press`) | Submenu in that cascade (`parent-close`) |
| ------------ | ------------ | -------------------------------- | --------------------------------- | ---------------------------------------- |
| default      | observer     | 1.9 ms, 0/2                      | 1.3–1.7 ms, 0/2                   | 1.8–2.3 ms, 0/2                          |
| default      | onOpenChange | 602.7–618 ms, 2/2                | 603.4–612.7 ms, 2/2               | 604.1–613.6 ms, 2/2                      |
| default      | sentinel     | 608.4–628.6 ms, 2/2              | 616.6–627 ms, 2/2                 | 617.4–627.6 ms, 2/2                      |
| keep-mounted | observer     | 1.9–2.1 ms, 0/2                  | 1.5–1.6 ms, 0/2                   | 2.2–2.4 ms, 0/2                          |
| keep-mounted | onOpenChange | 606.4–612.7 ms, 2/2              | 602.7–608.6 ms, 2/2               | 603.4–609.5 ms, 2/2                      |
| keep-mounted | sentinel     | 608.5–612.2 ms, 2/2              | 606.9–632.1 ms, 2/2               | 607.5–632.7 ms, 2/2                      |

Each cell is close → gone, then final frames reached / runs. `MenuSub.onOpenChange` does fire
in a cascade, with reason `parent-close`. The action (`find-next`) ran in every case.

### Programmatic closes (Popover, x5, `PopoverControlled` story)

| Hook         | Close                               | `onOpenChange` fired | Gone (ms), run 1 / run 2 | Final frame |
| ------------ | ----------------------------------- | -------------------- | ------------------------ | ----------- |
| observer     | app sets controlled `open` to false | **no**               | 0 / 0                    | 0/2         |
| observer     | `controller.close()`                | yes (`imperative`)   | 2 / 2.2                  | 0/2         |
| onOpenChange | app sets controlled `open` to false | **no**               | 0 / 0                    | **0/2**     |
| onOpenChange | `controller.close()`                | yes (`imperative`)   | 603.7 / 602.6            | 2/2         |
| sentinel     | app sets controlled `open` to false | **no**               | 614.7 / 605              | 2/2         |
| sentinel     | `controller.close()`                | yes (`imperative`)   | 602.3 / 618.1            | 2/2         |

For a controlled close, "gone" is measured from `data-open` being removed. 0 ms means
removal happened in the same task as the state change.

### `keepMounted`

- Core flips `hidden` at the same moment it would unmount: when its own `animateOut`
  settles. That is 1.6–2.3 ms after the close with nothing in the snapshot (observer), and
  at the tween's end with a held exit. It also leaves the top layer: every settled
  kept-mounted sample reads `hidden` together with `:popover-open` false. A hidden node is
  out of the top layer and `display: none`, so the motion layer cannot keep it visible from
  state.
- What `keepMounted` buys: node identity and Solid state across opens. What it does not:
  any say over when the node hides. With an unheld exit, the whole exit is cut, plus the
  pop-in artifact above.
- Reopen during a held exit keeps the same node in the default mode too, because core holds
  it, so `keepMounted` is not needed for continuity.

### Harness checks (ruled out before trusting a result)

- **No retained nodes.** No Playwright `ElementHandle` or `Locator` is held across a
  close. The sampler and `settled()` re-query by `data-testid`, and every DOM read is an
  `evaluate`. A removed node therefore reads as `count: 0`, never as a stale node.
- **Clickable content.** Content is styled (min-width 220 px, padding, border) and verified
  visible and `:popover-open`. Presses go to triggers and items by test id or role, or are
  keyboard-only (Enter, arrows, Escape).
- **First-use jank.** The first exploratory run timed a 160 ms spring at 238 ms and missed
  frames. That was module and style first-use cost. Every test now does one full open/close
  before measuring.
- **MutationObserver value read.** The first sampler read the current attribute value, so a
  set and an unset in one task (core's synchronous `animateOut` without animations) looked
  like two unsets. It now derives set/unset from `oldValue`.
- **Analysis window.** The first programmatic-close analysis matched the later controller
  close's event for the prop close (identical numbers). The window is now bounded. Both
  runs were re-run after the fix.
- **Reproduced twice.** Every "cut" claim (observer: 36 exit rows, 12 close-during-enter, 6
  submenu rows, 2 controlled; onOpenChange: the controlled prop close) holds in 2 of 2
  runs. The 5× variant makes the result independent of frame timing, and the core source
  explains it.

## What this means for Glaze's motion layer

- **`src/motion/fluid/popup.ts`.**
  - `attachFluidPopupState` keeps its shape, with `data-state === 'open'` becoming
    `hasAttribute('data-open')`. The original calls `show()` / `hide()` directly from the
    observer; the spike does the same.
  - The `present` signals and `onExited → setPresent(false)` in `popover.tsx` (and `menu.tsx`)
    go away. Core owns mount and `hidden`; there is no `present` to drive.
  - Each popup content needs the sentinel. Register one property once, e.g.
    `@property --glaze-exit` in `reset.css` or via `CSS.registerProperty` in the motion
    module. Then add one rule on `[data-ending-style]` whose `transition-duration` is the
    tier's exit token: the same StyleX `motion` variable that `resolveExit` reads, so
    theming keeps one source.
  - The tween and the sentinel must agree. A sentinel shorter than the tween cuts the tail;
    a longer one only holds the node (and `inert`) longer.
- **`followOpen`'s microtask** existed because Ark committed `open` and the unhide in one
  flush. Under ui-sdk, `show()` already runs before the first paint (0 frames painted
  before it in 72 samples). The microtask can stay; it is not needed for correctness.
- **`menu.ts` (`attachFluidMenu`) and any binding that calls `setOpen` from a Solid
  `createEffect`.** An effect runs after the closing task, so it is just as late as the
  observer. The same sentinel applies. Highlights, merged selection blocks and the ring
  tear down on `hide()` as today.
- **`panel.ts` (dialog, drawer).** Its transform runs through motion values, which are
  JS-driven and invisible to `getAnimations()` under any hook. Only its opacity is WAAPI.
  The sentinel covers it regardless; `onOpenChange` would cover it only through the
  equal-duration opacity. Not measured here: the backdrop part and `::backdrop`, which core
  also waits on, and drawer swipe exits.
- **Height and width tweens (`collapse.ts`, accordion panels).** These are JS-driven per the
  classification. If a core-owned exit hides those parts, they need the same treatment or
  ui-sdk's `--accordion-panel-height` with CSS. This belongs to S3, not measured here.
- **Attachments that only read state.** `switch.ts` (`data-state="checked"`),
  `hover-open-click.ts`, `sidebar-menu.ts`, `thinking-steps.ts`, `accordion.ts` item state.
  These are not presence: retarget them to the boolean attributes (`data-open`,
  `data-checked`, `data-closed`) and update each `attributeFilter`. They have no timing
  dependency on core presence.

## Upstream ask

Optional, to retire the sentinel; vercel-labs/ui. A presence hook on popup content parts
and the shared helper:

```ts
// PopoverContent, MenuContent, MenuSubContent, SelectContent, DialogContent, …,
// and animateOut(el, done, { exit })
exit?: (element: HTMLElement, signal: AbortSignal) => PromiseLike<unknown> | void
```

- Called synchronously inside `animateOut`, after `data-ending-style` and `inert` are set.
- Its promise is joined to the `getAnimations()` wait, and an empty snapshot no longer
  short-circuits it.
- `signal` aborts when the popup reopens (the existing `pendingResets` path) or unmounts.
- The existing fallback timer still applies, so a stalled promise cannot keep the node
  mounted.

A smaller alternative: take the `getAnimations()` snapshot after a microtask. That would
catch an observer- or effect-started opacity animation, but not `motion`'s independent
transforms (a frame late) or JS-driven values. The explicit promise is the API to ask for.

## Commands run

All from the worktree root.

| #   | Command                                                                                                                                                                                                                                                                                                                      | Exit         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1   | `bun run worktree:setup`                                                                                                                                                                                                                                                                                                     | 0            |
| 2   | `sed -i '' -E 's/…rc\.18…/…rc.21…/' package.json && bun add -d --exact @ui-sdk/core@0.1.0-beta.1 @ui-sdk/solid@0.1.0-beta.1` (BSD `sed` syntax; this sed is GNU)                                                                                                                                                             | 2            |
| 3   | `sed -i -E 's/"(solid-js\|@solidjs/web\|@solidjs/diagnostics\|@solidjs/babel-plugin\|@solidjs/compiler\|@solidjs/signals)": "2.0.0-rc.18"/"\1": "2.0.0-rc.21"/' package.json && bun add -d --exact @ui-sdk/core@0.1.0-beta.1 @ui-sdk/solid@0.1.0-beta.1` (devDependencies and overrides; peer ranges left at `^2.0.0-rc.18`) | 0            |
| 4   | `bunx storybook dev --ci --exact-port --no-open --host 127.0.0.1 -p 12340` (background; stopped with `pkill` before run 2)                                                                                                                                                                                                   | 144 (killed) |
| 5   | `GLAZE_REMOTE=true GLAZE_STORYBOOK_URL=http://127.0.0.1:12340 bunx playwright test tests/spike/explore.spec.ts …` (exploration, 4 invocations; spec deleted afterwards)                                                                                                                                                      | 0 each       |
| 6   | `GLAZE_REMOTE=true … bunx playwright test tests/spike/s1-presence.spec.ts -g "classification\|popover default observer enter and exit"` (results directory missing)                                                                                                                                                          | 1            |
| 7   | `GLAZE_REMOTE=true … bunx playwright test tests/spike/s1-presence.spec.ts -g "popover default .* enter and exit"`                                                                                                                                                                                                            | 0            |
| 8   | Run 1: `GLAZE_REMOTE=true GLAZE_STORYBOOK_URL=http://127.0.0.1:12340 bunx playwright test tests/spike/s1-presence.spec.ts --reporter=line` (79 passed, 11.0 min)                                                                                                                                                             | 0            |
| 9   | Run 2: `S1_RUN=2 bunx playwright test tests/spike/s1-presence.spec.ts --reporter=line` (standard config, own Storybook; 79 passed, 11.5 min)                                                                                                                                                                                 | 0            |
| 10  | `S1_RUN=1 bunx playwright test tests/spike/s1-presence.spec.ts -g "programmatic close"` (3 invocations: the first two had the analysis-window bug, results superseded)                                                                                                                                                       | 0 each       |
| 11  | `S1_RUN=2 bunx playwright test tests/spike/s1-presence.spec.ts -g "programmatic close"`                                                                                                                                                                                                                                      | 0            |
| 12  | `bun run typecheck` (5/5 programs ok; `tsconfig.json` includes `stories` and `tests`)                                                                                                                                                                                                                                        | 0            |
| 13  | `bunx vp fmt stories/spike tests/spike` and `bunx vp fmt docs/ui-sdk-migration/spikes/S1-presence.results.json`                                                                                                                                                                                                              | 0            |
| 14  | `bun run lint`: fails at `vp fmt --check` on `docs/ui-sdk-migration/plan.md` and `docs/studies/ui-sdk/capability-map.md`, both unformatted at HEAD `1c9e19c1` and not touched here. `vp lint` passed with no diagnostic in spike files.                                                                                      | 1            |
| 15  | The lint steps after `fmt`, one by one: `lint-headless-boundary`, `lint-patterns-boundary`, `lint-no-dynamic-component`, `check-reset-font-free`, `generate-pencil-tokens --check`, `generate-reveal --check`, `bun run deadcode`                                                                                            | 0 each       |

The rest of the suite (`bun run test`, `test:headless`, SSR) was not run on rc.21; that was
outside this spike.

## Open questions

- **Dialog and drawer.** Not measured: the Backdrop part, `::backdrop` (core's `longest()`
  reads it), `panel.ts`'s motion-value transform, and drawer and sheet swipe exits
  (`presentation="sheet"`).
- **Tooltip** content is always kept mounted, per the capability map. Same mechanism
  expected, not measured.
- **Throttled tab.** With the sentinel, core's fallback timer is `exit + 50` ms and
  `exitFallbackMs` is `exit + 100` ms. Not exercised.
- **Sentinel CSS shape.** Can StyleX emit `transition` on a registered custom property per
  tier, or must the rule ship as plain CSS over tokens (see the StyleX vs CSS scope note)?
  This decides where `@property` lives.
- **≤1-frame early release** with the `onOpenChange` hook at 1× (2 of 16 samples, not
  reproduced): moot if the sentinel is adopted.
- **Upstream reception.** Would vercel-labs/ui accept the `exit` hook? Not blocking.
- **Height and width exits** on core-owned panels (accordion, collapsible, navigation menu
  viewport) belong to S3.
