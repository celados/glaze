import 'package:flutter/widgets.dart';

/// The focus ring as Glaze draws it on most controls: a `box-shadow: 0 0 0 width color` around [box], i.e. a band of [width] just outside the
/// box, its corners [box]'s plus [width].
void paintOuterRing(Canvas canvas, RRect box, Color color, {double width = 1}) {
  if (color.a == 0 || width <= 0) return;
  canvas.drawDRRect(box.inflate(width), box, Paint()..color = color);
}

/// A band of [width] just inside [box] (`box-shadow: inset 0 0 0 width`).
void paintInnerRing(Canvas canvas, RRect box, Color color, {double width = 1}) {
  if (color.a == 0 || width <= 0) return;
  canvas.drawDRRect(box, box.deflate(width), Paint()..color = color);
}

/// A bordered ring of [width] centered on nothing: the inside edge sits on
/// [box] (CSS `border` on a `box-sizing: border-box` element of [box]).
void paintInnerBorder(Canvas canvas, RRect box, Color color, {double width = 1}) {
  if (color.a == 0 || width <= 0) return;
  canvas.drawDRRect(box, box.deflate(width), Paint()..color = color);
}

/// Rounded rect with a uniform radius.
RRect rrectOf(Rect r, double radius) =>
    RRect.fromRectAndRadius(r, Radius.circular(radius.clamp(0, r.shortestSide / 2)));

/// Linear interpolation of colors through three states: rest → hover → active.
Color lerp3(Color rest, Color hover, Color active, double h, double a) =>
    Color.lerp(Color.lerp(rest, hover, h), active, a)!;
