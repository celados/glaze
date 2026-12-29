// Ported from vercel-labs/ui packages/core/src/foundation/motion/handoff.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// content-scroll.ts is not ported: its `scroll` / `fling-scroll` effects
// drive scrollTop by hand. In Flutter the scroll stays Flutter's; only this
// decision comes across, and the raw sheet's ScrollPosition applies it to
// each delta (splitting it at the boundary).

/// Who owns a move over a scroll area inside the sheet.
enum HandoffOwner { sheet, scroll }

/// iOS's `prefersScrollingExpandsWhenScrolledToEdge` and Material's
/// pre-scroll / post-scroll rules in one function. "Start" is the scroll
/// area's edge in the direction that shrinks the sheet.
HandoffOwner handoff({
  required bool towardMore,
  required bool scrollAtStart,
  required bool atLargest,
  required bool expandOnScroll,
}) {
  if (!towardMore) return scrollAtStart ? HandoffOwner.sheet : HandoffOwner.scroll;
  return !atLargest && expandOnScroll ? HandoffOwner.sheet : HandoffOwner.scroll;
}
