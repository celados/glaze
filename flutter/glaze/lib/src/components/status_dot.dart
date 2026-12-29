import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../theme/theme.dart';

/// A connection's state, as a [GlazeStatusDot] draws it.
enum GlazeDotStatus {
  /// Up: a filled `success.primary` dot.
  online,

  /// Partly up (say the proxy is down, the tailnet and direct paths work):
  /// the left half filled, inside a 1.6px ring, both `success.primary`.
  partial,

  /// Needs the user (rejoin, approve): a filled `brand.primary` dot.
  attention,

  /// Down (not running, removed): a filled `colors.mutedForeground` dot.
  offline,

  /// Not set up yet (first run): a 1.6px `colors.mutedForeground` ring.
  absent,
}

/// A small status dot in front of a line of text (a Glaze extension; the web
/// has no counterpart, the look is Glaze's own): solid, half
/// or hollow, in a status color. [status] is live: only the dot repaints.
///
/// [color] overrides the status color; [semanticLabel] names the state for
/// assistive tech (null: decorative, say it in the text beside it).
class GlazeStatusDot extends StatelessWidget {
  const GlazeStatusDot({super.key, required this.status, this.size = 8, this.color, this.semanticLabel});

  final Readable<GlazeDotStatus> status;

  /// The diameter (default 8).
  final double size;

  /// Replaces the status color for every state.
  final Color? Function(GlazeDotStatus status)? color;

  /// Labels per state; null makes the dot decorative.
  final String Function(GlazeDotStatus status)? semanticLabel;

  /// The color of [s] in [t].
  static Color colorOf(GlazeDotStatus s, GlazeThemeData t) => switch (s) {
    GlazeDotStatus.online || GlazeDotStatus.partial => t.success.primary,
    GlazeDotStatus.attention => t.brand.primary,
    GlazeDotStatus.offline || GlazeDotStatus.absent => t.colors.mutedForeground,
  };

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final dot = SizedBox.square(
      dimension: size,
      child: ReactivePaint(painter: _DotPainter(status, t, color)),
    );
    final label = semanticLabel;
    if (label == null) return ExcludeSemantics(child: dot);
    return Reactive(
      builder: (context) => Semantics(label: label(status.value), child: dot),
    );
  }
}

class _DotPainter extends ReactivePainter {
  _DotPainter(this.status, this.theme, this.color);
  final Readable<GlazeDotStatus> status;
  final GlazeThemeData theme;
  final Color? Function(GlazeDotStatus)? color;

  static const _ring = 1.6;

  @override
  void paint(Canvas canvas, Size size) {
    final s = status.value;
    final c = color?.call(s) ?? GlazeStatusDot.colorOf(s, theme);
    final center = size.center(Offset.zero);
    final r = size.shortestSide / 2;
    final fill = Paint()
      ..color = c
      ..isAntiAlias = true;
    final ring = Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = _ring
      ..isAntiAlias = true;
    switch (s) {
      case GlazeDotStatus.online || GlazeDotStatus.attention || GlazeDotStatus.offline:
        canvas.drawCircle(center, r, fill);
      case GlazeDotStatus.partial:
        final circle = Rect.fromCircle(center: center, radius: r);
        canvas
          ..save()
          ..clipRect(Rect.fromLTRB(circle.left, circle.top, center.dx, circle.bottom))
          ..drawCircle(center, r, fill)
          ..restore()
          ..drawCircle(center, r - _ring / 2, ring);
      case GlazeDotStatus.absent:
        canvas.drawCircle(center, r - _ring / 2, ring);
    }
  }
}
