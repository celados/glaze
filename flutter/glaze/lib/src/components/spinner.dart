import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// The Fluid Functionalism loading glyph (`src/components/spinner.tsx`): a
/// figure-eight whose dash travels the loop in `motion.loop` (2s) while it
/// breathes between 15% and 40% of the length over `motion.loopBreath` (4s).
///
/// Reads rill's shared `Clock.phase`, so it only ticks while it is visible,
/// the app is visible and reduced motion is off; under reduced motion it draws
/// the dash at rest and reads no clock. Repaints only: no rebuild per frame.
class GlazeSpinner extends StatelessWidget {
  const GlazeSpinner({super.key, this.size, this.strokeWidth = 1.125, this.color, this.label = 'Loading'});

  /// Glyph box; default the density's control height (the button's box).
  final double? size;

  /// In the glyph's 24-unit box (FF's Button: 1.125).
  final double strokeWidth;

  /// Default the current text color.
  final Color? color;

  /// The status' accessible name; null makes it decorative.
  final String? label;

  static final Readable<double> _travel = Pulse.phase(GlazeMotionTokens.loop);
  static final Readable<double> _breath = Pulse.phase(GlazeMotionTokens.loopBreath);

  @override
  Widget build(BuildContext context) {
    final s = size ?? GlazeTheme.of(context).size.control;
    final c = color ?? DefaultTextStyle.of(context).style.color ?? const Color(0xFF000000);
    final glyph = SizedBox.square(
      dimension: s,
      child: ReactivePaint(
        painter: _SpinnerPainter(c, strokeWidth, still: MediaQuery.maybeDisableAnimationsOf(context) ?? false),
      ),
    );
    return label == null
        ? ExcludeSemantics(child: glyph)
        : Semantics(
            label: label,
            liveRegion: true,
            child: ExcludeSemantics(child: glyph),
          );
  }
}

final _figure = () {
  final p = Path()
    ..moveTo(12, 12)
    ..cubicTo(14, 8.5, 19, 8.5, 19, 12)
    ..cubicTo(19, 15.5, 14, 15.5, 12, 12)
    ..cubicTo(10, 8.5, 5, 8.5, 5, 12)
    ..cubicTo(5, 15.5, 10, 15.5, 12, 12)
    ..close();
  return p.computeMetrics().first;
}();

class _SpinnerPainter extends ReactivePainter {
  _SpinnerPainter(this.color, this.strokeWidth, {required this.still});
  final Color color;
  final double strokeWidth;

  /// Reduced motion: the dash at rest, without reading the clocks (a stopped
  /// decorative clock still returns its last sample).
  final bool still;

  @override
  void paint(Canvas canvas, Size size) {
    final travel = still ? 0.0 : GlazeSpinner._travel.value;
    final breath = still ? 0.0 : GlazeSpinner._breath.value;
    // spinner-dash: 15 → 40 → 15 (ease-in-out per half).
    final half = breath < 0.5 ? breath * 2 : (1 - breath) * 2;
    final dash = 15 + 25 * Curves.easeInOut.transform(half);
    final metric = _figure;
    final unit = metric.length / 100;
    // stroke-dashoffset: 0 → -100: the dash moves forward along the path.
    final start = (travel * 100) % 100;
    final scale = size.shortestSide / 24;
    canvas
      ..save()
      ..scale(scale);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;
    final from = start * unit, to = (start + dash) * unit;
    final path = metric.extractPath(from, to.clamp(0, metric.length));
    if (to > metric.length) path.addPath(metric.extractPath(0, to - metric.length), ui.Offset.zero);
    canvas.drawPath(path, paint);
    canvas.restore();
  }
}
