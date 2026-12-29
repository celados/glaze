// Ported from vercel-labs/ui packages/core/src/foundation/motion/projection.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).

/// How far something thrown at [velocity] px/ms travels before it stops,
/// slowing by [rate] per ms (UIScrollView: 0.998 `.normal`, 0.99 `.fast`;
/// WWDC18 803).
double projectDistance(double velocity, double rate) => (velocity * rate) / (1 - rate);

/// The index of the candidate extent a release settles on. [candidates] are
/// ascending extents, including 0 when the sheet can be dismissed; [velocity]
/// is the extent's, in px/ms, positive when growing.
int chooseSnapTarget({
  required double extent,
  required double velocity,
  required List<double> candidates,
  required double rate,
  required double minFlingVelocity,
  required bool skipSnapPoints,
}) {
  if (velocity.abs() < minFlingVelocity) return nearestIndex(candidates, extent);
  final projected = extent + projectDistance(velocity, rate);
  final nextInDirection = _firstBeyond(candidates, extent, velocity.sign);
  var target = nearestIndex(candidates, projected);
  final isBehind = velocity > 0 ? candidates[target] <= extent + 0.5 : candidates[target] >= extent - 0.5;
  if (isBehind && nextInDirection != -1) target = nextInDirection;
  if (!skipSnapPoints && nextInDirection != -1) {
    target = velocity > 0
        ? (target < nextInDirection ? target : nextInDirection)
        : (target > nextInDirection ? target : nextInDirection);
  }
  return target;
}

/// The index of the candidate nearest [value].
int nearestIndex(List<double> candidates, double value) {
  var best = 0;
  for (var i = 1; i < candidates.length; i++) {
    if ((candidates[i] - value).abs() < (candidates[best] - value).abs()) best = i;
  }
  return best;
}

// The first candidate strictly past `extent` in `direction`, or -1.
int _firstBeyond(List<double> candidates, double extent, double direction) {
  if (direction > 0) return candidates.indexWhere((c) => c > extent + 0.5);
  for (var i = candidates.length - 1; i >= 0; i--) {
    if (candidates[i] < extent - 0.5) return i;
  }
  return -1;
}
