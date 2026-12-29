import 'package:flutter/widgets.dart';

import '../theme/theme.dart';

/// Which mark a [GlazeStatusGlyph] cuts out (`StatusGlyphStatus`).
enum GlazeStatusGlyphStatus { info, success, warning, error }

/// Fluid Functionalism's banner status glyphs (`src/components/status-glyph.tsx`,
/// FF registry/default/banner.tsx): the four statuses are filled shapes (a
/// disc, or a rounded triangle for warning) with the mark cut out in the page
/// color, since a solid shape carries the status color at 16-20px far better
/// than a 1.5px outline.
///
/// - [size]: the box edge, default the density's icon size.
/// - [color]: the fill; default the status role's primary (info blue, success
///   green, warning amber, error red). The web paints `currentColor`.
/// - [cutout]: the mark's color, default the page background (the web's
///   `strokeClass`).
/// - [semanticLabel]: the announced name (default "Information", "Success",
///   "Warning" or "Error"). The web glyph is decorative (`aria-hidden`):
///   pass [decorative] when text beside it already says the status.
class GlazeStatusGlyph extends StatelessWidget {
  const GlazeStatusGlyph({
    super.key,
    required this.status,
    this.size,
    this.color,
    this.cutout,
    this.semanticLabel,
    this.decorative = false,
  });

  final GlazeStatusGlyphStatus status;
  final double? size;
  final Color? color;
  final Color? cutout;
  final String? semanticLabel;
  final bool decorative;

  static String _name(GlazeStatusGlyphStatus s) => switch (s) {
    GlazeStatusGlyphStatus.info => 'Information',
    GlazeStatusGlyphStatus.success => 'Success',
    GlazeStatusGlyphStatus.warning => 'Warning',
    GlazeStatusGlyphStatus.error => 'Error',
  };

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final fill =
        color ??
        switch (status) {
          GlazeStatusGlyphStatus.info => t.info.primary,
          GlazeStatusGlyphStatus.success => t.success.primary,
          GlazeStatusGlyphStatus.warning => t.warning.primary,
          GlazeStatusGlyphStatus.error => t.danger.primary,
        };
    final glyph = SizedBox.square(
      dimension: size ?? t.size.icon,
      child: CustomPaint(painter: _GlyphPainter(status, fill, cutout ?? t.colors.background)),
    );
    if (decorative) return ExcludeSemantics(child: glyph);
    return Semantics(label: semanticLabel ?? _name(status), image: true, excludeSemantics: true, child: glyph);
  }
}

class _GlyphPainter extends CustomPainter {
  _GlyphPainter(this.status, this.fill, this.cutout);
  final GlazeStatusGlyphStatus status;
  final Color fill;
  final Color cutout;

  // The web viewBox is 24 units.
  static final _triangle = Path()
    ..moveTo(21.73, 18)
    ..relativeLineTo(-8, -14)
    ..arcToPoint(const Offset(10.25, 4), radius: const Radius.circular(2), clockwise: false)
    ..lineTo(2.25, 18)
    ..arcToPoint(const Offset(4, 21), radius: const Radius.circular(2), clockwise: false)
    ..lineTo(20, 21)
    ..arcToPoint(const Offset(21.73, 18), radius: const Radius.circular(2), clockwise: false)
    ..close();

  static final _success = Path()
    ..moveTo(8.5, 12.25)
    ..lineTo(11, 14.75)
    ..lineTo(15.5, 9.75);

  // `h.01` dots are 0.01-long segments under round caps.
  static final _warning = Path()
    ..moveTo(12, 9.5)
    ..lineTo(12, 13)
    ..moveTo(12, 17)
    ..lineTo(12.01, 17);
  static final _error = Path()
    ..moveTo(12, 7.5)
    ..lineTo(12, 12.5)
    ..moveTo(12, 16.5)
    ..lineTo(12.01, 16.5);
  static final _info = Path()
    ..moveTo(12, 16.5)
    ..lineTo(12, 11.5)
    ..moveTo(12, 7.5)
    ..lineTo(12.01, 7.5);

  @override
  void paint(Canvas canvas, Size size) {
    canvas
      ..save()
      ..scale(size.width / 24, size.height / 24);
    final paint = Paint()
      ..color = fill
      ..isAntiAlias = true;
    if (status == GlazeStatusGlyphStatus.warning) {
      canvas.drawPath(_triangle, paint);
      canvas.drawPath(
        _triangle,
        Paint()
          ..color = fill
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5
          ..strokeJoin = StrokeJoin.round,
      );
    } else {
      canvas.drawCircle(const Offset(12, 12), 10.5, paint);
    }
    final mark = switch (status) {
      GlazeStatusGlyphStatus.success => _success,
      GlazeStatusGlyphStatus.warning => _warning,
      GlazeStatusGlyphStatus.error => _error,
      GlazeStatusGlyphStatus.info => _info,
    };
    canvas.drawPath(
      mark,
      Paint()
        ..color = cutout
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.25
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..isAntiAlias = true,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_GlyphPainter old) => old.status != status || old.fill != fill || old.cutout != cutout;
}
