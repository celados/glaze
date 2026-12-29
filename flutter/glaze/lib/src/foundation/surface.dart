import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';

import '../theme/theme.dart';
import '../tokens/tokens.g.dart';

/// Paints CSS `box-shadow`s around (and, for `inset`, inside) [box] as the
/// browser does: blur is a Gaussian of sigma blur / 2, spread grows or shrinks
/// the shape, and an outer shadow never paints under the box itself.
void paintBoxShadows(Canvas canvas, RRect box, List<GlazeBoxShadow> shadows) {
  for (final s in shadows) {
    if (s.color.a == 0) continue;
    final paint = Paint()..color = s.color;
    if (s.blur > 0) paint.maskFilter = MaskFilter.blur(BlurStyle.normal, s.blur / 2);
    if (!s.inset) {
      final shape = _grow(box.shift(Offset(s.dx, s.dy)), s.spread);
      canvas
        ..save()
        ..clipPath(
          Path()
            ..fillType = PathFillType.evenOdd
            ..addRect(box.outerRect.inflate(s.blur * 2 + s.spread.abs() + s.dx.abs() + s.dy.abs() + 4))
            ..addRRect(box),
        )
        ..drawRRect(shape, paint)
        ..restore();
    } else {
      final hole = _grow(box.shift(Offset(s.dx, s.dy)), -s.spread);
      canvas
        ..save()
        ..clipRRect(box)
        ..drawPath(
          Path()
            ..fillType = PathFillType.evenOdd
            ..addRect(box.outerRect.inflate(s.blur * 2 + 4))
            ..addRRect(hole),
          paint,
        )
        ..restore();
    }
  }
}

RRect _grow(RRect r, double by) {
  if (by == 0) return r;
  ui.Radius g(ui.Radius x) =>
      ui.Radius.elliptical((x.x + by).clamp(0, double.infinity), (x.y + by).clamp(0, double.infinity));
  final rect = r.outerRect.inflate(by);
  if (rect.width <= 0 || rect.height <= 0) return RRect.zero;
  return RRect.fromRectAndCorners(
    rect,
    topLeft: g(r.tlRadius),
    topRight: g(r.trRadius),
    bottomLeft: g(r.blRadius),
    bottomRight: g(r.brRadius),
  );
}

/// The substrate level a region sits on (FF's SurfaceProvider; the web's
/// `surfaceScope[n]` themes). Raised parts open relative to it: a popup two
/// levels above where it opens.
class GlazeElevation extends InheritedWidget {
  const GlazeElevation({super.key, required this.level, required super.child});

  /// 1 (the page) to 8.
  final int level;

  static int of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<GlazeElevation>()?.level ?? 1;

  @override
  bool updateShouldNotify(GlazeElevation old) => old.level != level;
}

extension GlazeSurfaceLevels on GlazeThemeData {
  /// `surfaces.surface<level>` (clamped to 1–8).
  Color surface(int level) => switch (level.clamp(1, 8)) {
    1 => surfaces.surface1,
    2 => surfaces.surface2,
    3 => surfaces.surface3,
    4 => surfaces.surface4,
    5 => surfaces.surface5,
    6 => surfaces.surface6,
    7 => surfaces.surface7,
    _ => surfaces.surface8,
  };

  /// The theme's shadow ladder.
  GlazeShadows get shadowLadder => GlazeShadows.resolve(mode: mode);

  /// `shadows.shadow<level>` (0 is none).
  List<GlazeBoxShadow> shadow(int level) {
    final l = shadowLadder;
    return switch (level.clamp(0, 8)) {
      0 => const [],
      1 => l.shadow1,
      2 => l.shadow2,
      3 => l.shadow3,
      4 => l.shadow4,
      5 => l.shadow5,
      6 => l.shadow6,
      7 => l.shadow7,
      _ => l.shadow8,
    };
  }
}

/// A raised surface (FF `surfaceClasses(level, shadowLevel)`): the level's
/// background and a shadow from the ladder, at [radius]. The children sit on
/// [level] ([GlazeElevation]), so a popup opened inside lands higher.
class GlazeSurface extends StatelessWidget {
  const GlazeSurface({
    super.key,
    required this.child,
    this.level,
    this.raise = 0,
    this.shadow,
    this.radius,
    this.padding,
    this.color,
    this.clip = true,
  });

  final Widget child;

  /// An absolute level; else the substrate plus [raise].
  final int? level;
  final int raise;

  /// The shadow step; default the level.
  final int? shadow;

  /// Default `shape.container`.
  final double? radius;
  final EdgeInsetsGeometry? padding;

  /// Overrides the level's background.
  final Color? color;

  /// Clip the content to the corners.
  final bool clip;

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final l = (level ?? GlazeElevation.of(context) + raise).clamp(1, 8);
    final r = radius ?? t.shape.container;
    Widget body = padding == null ? child : Padding(padding: padding!, child: child);
    if (clip) body = ClipRRect(borderRadius: BorderRadius.circular(r), child: body);
    return GlazeElevation(
      level: l,
      child: CustomPaint(painter: _SurfacePainter(color ?? t.surface(l), t.shadow(shadow ?? l), r), child: body),
    );
  }
}

class _SurfacePainter extends CustomPainter {
  _SurfacePainter(this.color, this.shadows, this.radius);
  final Color color;
  final List<GlazeBoxShadow> shadows;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final box = RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(radius));
    canvas.drawRRect(box, Paint()..color = color);
    paintBoxShadows(canvas, box, shadows);
  }

  @override
  bool shouldRepaint(_SurfacePainter old) => old.color != color || old.shadows != shadows || old.radius != radius;
}
