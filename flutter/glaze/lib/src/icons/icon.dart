import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'icons.g.dart';

export 'icons.g.dart';

/// An icon's geometry: sigil's const icon data, etched from the same
/// `icons.json` as the web's `src/components/icons.tsx`
/// (`sigil etch "{ output: 'flutter/glaze/lib/src/icons/icons.g.dart', format: 'dart', atlas: true }"`
/// from the repository root). The icons are top-level consts named after the
/// web components: `IconChevronDown` → `iconChevronDown`.
typedef GlazeIconData = SigilIconData;

/// Draws a [GlazeIconData].
///
/// - [size]: the box, default the [IconTheme] size (Glaze: `size.icon`, 16).
/// - [color]: default the current text color ([DefaultTextStyle]), as the
///   web's `currentColor`.
/// - [strokeWidth]: viewBox units, as the web's `stroke-width` on the `<svg>`
///   (FF draws glyphs at 1.5, 2 on hover); default the icon's own.
///
/// [colorOf] / [strokeWidthOf] take live values: the icon repaints without a
/// rebuild (a button's hover stroke cue).
class GlazeIcon extends StatelessWidget {
  const GlazeIcon(
    this.icon, {
    super.key,
    this.size,
    this.color,
    this.strokeWidth,
    this.colorOf,
    this.strokeWidthOf,
    this.semanticLabel,
  });

  final GlazeIconData icon;
  final double? size;
  final Color? color;
  final double? strokeWidth;
  final Readable<Color>? colorOf;
  final Readable<double>? strokeWidthOf;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final s = size ?? IconTheme.of(context).size ?? 16;
    final fallback =
        color ?? DefaultTextStyle.of(context).style.color ?? IconTheme.of(context).color ?? const Color(0xFF000000);
    final child = SizedBox.square(
      dimension: s,
      child: ReactivePaint(painter: _IconPainter(icon, colorOf, fallback, strokeWidthOf, strokeWidth)),
    );
    return semanticLabel == null
        ? ExcludeSemantics(child: child)
        : Semantics(label: semanticLabel, image: true, child: child);
  }
}

class _IconPainter extends ReactivePainter {
  _IconPainter(this.icon, this.colorOf, this.color, this.strokeOf, this.stroke);
  final GlazeIconData icon;
  final Readable<Color>? colorOf;
  final Color color;
  final Readable<double>? strokeOf;
  final double? stroke;

  @override
  void paint(Canvas canvas, Size size) =>
      paintSigilIcon(canvas, size, icon, color: colorOf?.value ?? color, strokeWidth: strokeOf?.value ?? stroke);
}
