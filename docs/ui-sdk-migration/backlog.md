# UI SDK defects: triage and backlog

Rule (owner, 2026-11-14; the repack retired 2026-12-07, blocking fixes are Glaze workarounds since): perfection is not the goal. A
UI SDK defect that does not stop normal use is written down in one line here and left alone; only
a blocking defect is investigated, patched and filed. All defects found so far are filed upstream;
the drafts in [upstream](upstream) carry the links.

**Blocking**: an app cannot use the component as documented (it breaks, loses state, or is
unusable or unnamed for assistive technology in normal use; a command list that hides the item
Enter would pick counts). Investigate on raw UI SDK and file it upstream. The Celados repack is
retired (Glaze takes official UI SDK as a peer), so the fix is the smallest workaround in the Glaze
layer that owns the symptom, with a comment naming the upstream issue, a spec that fails without
it, and a row under Blocking below. The [upstream sync](upgrade.md) deletes the workaround and the
row once a release fixes the issue. Downstream apps get the fix by depending on Glaze.

**Minor**: everything else: server HTML before hydration, a first animation frame, test-tool
false positives, type inference, feature requests. Add one line below with the issue link (file it
if it is quick to show; never build a reproduction harness for it), then move on. Do not patch,
do not write a workaround, do not let it block a batch. A `known` entry in a contract is enough
to keep a test honest.

## Blocking (worked around in Glaze until upstream fixes it)

None.

Earlier, in the repack era: a pending controlled input tearing down its parent component
([#523](https://github.com/vercel-labs/ui/issues/523)), was fixed upstream in 0.1.0-beta.12;
its `rootScope` patch was dropped in `0.1.0-beta.13-celados.1`.

## Minor (backlog, no work)

| Defect                                                                                                                                                                                                                                                                                                                                   | Issue                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Drawer: on first open a press on the backdrop or Escape before the lazy sheet loads is ignored. Once focus enters the sheet, the same input dismisses it (0.1.0-beta.26)                                                                                                                                                                 | [#2374](https://github.com/vercel-labs/ui/issues/2374) |
| FieldError leaves without an exit animation                                                                                                                                                                                                                                                                                              | [#519](https://github.com/vercel-labs/ui/issues/519)   |
| FieldError is not a live region (closed not planned: errors are announced through a shared live region, by design)                                                                                                                                                                                                                       | [#534](https://github.com/vercel-labs/ui/issues/534)   |
| Popup registers `--available-*` as non-inheriting document-wide (closed not planned: works as designed upstream)                                                                                                                                                                                                                         | [#525](https://github.com/vercel-labs/ui/issues/525)   |
| Server HTML: Field `aria-describedby` names `-description` with no description (the error id fixed in 0.1.0-beta.7)                                                                                                                                                                                                                      | [#520](https://github.com/vercel-labs/ui/issues/520)   |
| NumberInput: no spinbutton role                                                                                                                                                                                                                                                                                                          | [#494](https://github.com/vercel-labs/ui/issues/494)   |
| ScrollArea: a scrolling listbox's viewport is a tab stop (Select closes on Tab first)                                                                                                                                                                                                                                                    | not filed                                              |
| ScrollArea docs omit the corner's slot and `data-overflow-x`                                                                                                                                                                                                                                                                             | not filed                                              |
| ScrollArea: one hide delay (request)                                                                                                                                                                                                                                                                                                     | [#526](https://github.com/vercel-labs/ui/issues/526)   |
| Select: no event when the person picks the item already selected (request)                                                                                                                                                                                                                                                               | [#786](https://github.com/vercel-labs/ui/issues/786)   |
| PopoverTrigger on `<a href>`: `disabled` is not `aria-disabled`, the link stays live                                                                                                                                                                                                                                                     | not filed                                              |
| Popover: an input arriving after open is not focused (`initialFocus` runs at open only)                                                                                                                                                                                                                                                  | not filed (spike S2)                                   |
| A boolean `aria-busy` through a primitive renders as `aria-busy=""`                                                                                                                                                                                                                                                                      | not filed (spike S2)                                   |
| Tree: `TreeItemCheckbox` renders, `data-unchecked`, in a tree without `checkable`                                                                                                                                                                                                                                                        | not filed                                              |
| Command: controlled `value` relayed from the options effect (closed upstream; still seen at 0.1.0-beta.26 in the controlled story)                                                                                                                                                                                                       | [#582](https://github.com/vercel-labs/ui/issues/582)   |
| Command: rows from `CommandList`'s state function miss hydration keys                                                                                                                                                                                                                                                                    | not filed                                              |
| Server HTML: an open-by-default HoverCard or DatePicker, or a Dialog beside an open Popover, is replaced on hydration                                                                                                                                                                                                                    | not filed                                              |
| `checkPattern('combobox')` demands ArrowDown open a trigger menu, which opens on its trigger character                                                                                                                                                                                                                                   | (not filed)                                            |
| ScrollArea: `--scroll-area-thumb-height` / `-width` unset while the scrollbars are hidden (double overflow; referenced with no fallback, seen in 3 apps)                                                                                                                                                                                 | (not filed)                                            |
| Server HTML: Carousel writes `--carousel-interval` only on the client: a playing indicator has no progress duration until hydration                                                                                                                                                                                                      | (not filed)                                            |
| Popover aligned to the end near the screen edge shifts instead of flipping its alignment                                                                                                                                                                                                                                                 | (not filed)                                            |
| MenuItem with spread props reads its merged props untracked (dev `STRICT_READ_UNTRACKED`, since 0.1.0-beta.17/18; closed not planned upstream; allowlisted: Glaze's styled MenuItem and stories spreading onto the primitive)                                                                                                            | [#1388](https://github.com/vercel-labs/ui/issues/1388) |
| MenuContextTrigger: Shift+F10 does not open the menu in Chromium on macOS (documented; the ContextMenu key works). Seen in the site's /sink file-tree tile, 0.1.0-beta.24                                                                                                                                                                | (not filed)                                            |
| Observe: `elementOf(change.ref)` for a Switch returns its visually hidden `[data-slot="switch-input"]`, not the root the docs promise, so a highlight on it is invisible (0.1.0-beta.24)                                                                                                                                                 | (not filed)                                            |
| Server HTML: `Button` with `render={(p) => <a {...p} href="…" />}` emits `type="button"` and `disabled` (without `tabindex="-1"`) on the `<a>` before hydration, so a disabled link stays focusable and navigable until client bind corrects it (0.1.0-beta.25 removes `type="button"` after client bind, still in SSR HTML before bind) | (not filed)                                            |
| Server HTML: ScrollArea writes its six `--scroll-area-*` variables as `initial` on every content element (`contentShield`) so nested areas do not inherit them, about 0% of a page after brotli but repeated per area; an `@property … { inherits: false }` registration would do it once in CSS (0.1.0-beta.24)                         | (not filed)                                            |

## Recheck on the next UI SDK release

Both cases reproduce with the Solid parts alone in a production build of 0.1.0-beta.26.

- [Select](https://github.com/celados/glaze/issues/5) ([upstream #2242](https://github.com/vercel-labs/ui/issues/2242)).
  Render an open Select in a detached element, then connect it in a later task.
  Check the native popover, Escape, outside press and focus after selection.
- [Dialog and Drawer](https://github.com/celados/glaze/issues/16) ([upstream #2623](https://github.com/vercel-labs/ui/issues/2623)).
  Mount a Checkbox before a controlled Dialog and open the Dialog in the same update.
  Check that stacking terminates and Escape and backdrop press dismiss it.

## At an upgrade

Check the issue state (`gh issue view <n> -R vercel-labs/ui`), not the reproductions. Re-run a
reproduction only for a blocking defect, or for a minor one whose issue is closed as fixed (then
remove its stand-in or `known` entry). A blocking defect fixed upstream loses its workaround in
Glaze at the bump ([upgrade](upgrade.md)). Move a row only when its state changes.
