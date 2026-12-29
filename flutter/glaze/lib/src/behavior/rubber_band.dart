// Ported from vercel-labs/ui packages/core/src/foundation/motion/rubber-band.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).

// UIScrollView's rubber band: x px of travel past an edge shows as
// (1 − 1 / (x·c / d + 1))·d, which approaches but never reaches d.
// https://oleb.net/blog/2014/05/scrollview-inertia-bouncing-rubberbanding/
const iosRubberBandCoefficient = 0.55;

/// How far something dragged [overshoot] px past an edge shows, resisting
/// more the further it goes, like iOS.
double rubberBand(double overshoot, double dimension, [double coefficient = iosRubberBandCoefficient]) {
  if (overshoot <= 0) return 0;
  return (1 - 1 / ((overshoot * coefficient) / dimension + 1)) * dimension;
}

/// The travel that shows as [shown]. Used when a drag starts inside the band,
/// so the finger picks up the sheet where it is instead of jumping.
double rubberBandInverse(double shown, double dimension, [double coefficient = iosRubberBandCoefficient]) {
  if (shown <= 0) return 0;
  final ratio = (shown / dimension) < 0.999999 ? shown / dimension : 0.999999;
  return ((1 / (1 - ratio) - 1) * dimension) / coefficient;
}

/// d(shown)/d(travel). A release inside the band hands the spring the
/// finger's velocity times this slope, so the sheet doesn't jump in speed.
double rubberBandSlope(double overshoot, double dimension, [double coefficient = iosRubberBandCoefficient]) {
  if (overshoot <= 0) return 1;
  final base = (overshoot * coefficient) / dimension + 1;
  return coefficient / (base * base);
}
