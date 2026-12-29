import 'dart:math' as math;

import 'package:flutter/widgets.dart';

/// The side of the anchor a popup opens on (UI SDK `side`).
enum GlazeSide { top, bottom, left, right }

/// Where along that side (UI SDK `align`).
enum GlazeAlign { start, center, end }

/// Where a popup lands and the side it ended on (after flipping), with the
/// transform origin its enter motion scales from (UI SDK's
/// `--transform-origin`: the anchor's edge it opened from).
@immutable
class GlazePlacement {
  const GlazePlacement(this.offset, this.side, this.origin);
  final Offset offset;
  final GlazeSide side;

  /// In the popup's own coordinates.
  final Alignment origin;
}

/// Places a popup of [size] next to [anchor] inside [bounds] the way UI SDK's
/// popups do: on [side] at [align], [sideOffset] away, shifted by
/// [alignOffset]; it flips to the opposite side when it does not fit and the
/// other side has more room, then shifts along the side to stay
/// [collisionPadding] inside [bounds].
GlazePlacement glazePlace({
  required Rect anchor,
  required Size size,
  required Rect bounds,
  GlazeSide side = GlazeSide.bottom,
  GlazeAlign align = GlazeAlign.center,
  double sideOffset = 0,
  double alignOffset = 0,
  double collisionPadding = 8,
  TextDirection direction = TextDirection.ltr,
}) {
  final area = bounds.deflate(collisionPadding);
  double room(GlazeSide s) => switch (s) {
    GlazeSide.top => anchor.top - area.top - sideOffset,
    GlazeSide.bottom => area.bottom - anchor.bottom - sideOffset,
    GlazeSide.left => anchor.left - area.left - sideOffset,
    GlazeSide.right => area.right - anchor.right - sideOffset,
  };
  GlazeSide opposite(GlazeSide s) => switch (s) {
    GlazeSide.top => GlazeSide.bottom,
    GlazeSide.bottom => GlazeSide.top,
    GlazeSide.left => GlazeSide.right,
    GlazeSide.right => GlazeSide.left,
  };
  final vertical = side == GlazeSide.top || side == GlazeSide.bottom;
  final need = vertical ? size.height : size.width;
  var s = side;
  if (room(s) < need && room(opposite(s)) > room(s)) s = opposite(s);

  final rtl = direction == TextDirection.rtl;
  double cross() {
    final a = vertical ? (anchor.left, anchor.right, size.width) : (anchor.top, anchor.bottom, size.height);
    var effective = align;
    if (vertical && rtl && align != GlazeAlign.center) {
      effective = align == GlazeAlign.start ? GlazeAlign.end : GlazeAlign.start;
    }
    final base = switch (effective) {
      GlazeAlign.start => a.$1,
      GlazeAlign.center => (a.$1 + a.$2 - a.$3) / 2,
      GlazeAlign.end => a.$2 - a.$3,
    };
    return base + alignOffset;
  }

  var x = 0.0, y = 0.0;
  switch (s) {
    case GlazeSide.bottom:
      y = anchor.bottom + sideOffset;
      x = cross();
    case GlazeSide.top:
      y = anchor.top - sideOffset - size.height;
      x = cross();
    case GlazeSide.right:
      x = anchor.right + sideOffset;
      y = cross();
    case GlazeSide.left:
      x = anchor.left - sideOffset - size.width;
      y = cross();
  }
  // Shift to stay inside.
  x = math.max(area.left, math.min(x, area.right - size.width));
  y = math.max(area.top, math.min(y, area.bottom - size.height));

  // The origin: the anchor's center on the edge facing it.
  final cx = ((anchor.center.dx - x) / math.max(size.width, 1)).clamp(0.0, 1.0) * 2 - 1;
  final cy = ((anchor.center.dy - y) / math.max(size.height, 1)).clamp(0.0, 1.0) * 2 - 1;
  final origin = switch (s) {
    GlazeSide.bottom => Alignment(cx, -1),
    GlazeSide.top => Alignment(cx, 1),
    GlazeSide.right => Alignment(-1, cy),
    GlazeSide.left => Alignment(1, cy),
  };
  return GlazePlacement(Offset(x, y), s, origin);
}

/// Lays a popup out against its anchor: the layout delegate for an overlay
/// child, given the anchor's rect in the overlay's coordinates.
class GlazePopupLayout extends SingleChildLayoutDelegate {
  GlazePopupLayout({
    required this.anchor,
    this.side = GlazeSide.bottom,
    this.align = GlazeAlign.center,
    this.sideOffset = 0,
    this.alignOffset = 0,
    this.collisionPadding = 8,
    this.direction = TextDirection.ltr,
    this.onPlaced,
    this.matchAnchorWidth = false,
  });

  final Rect anchor;
  final GlazeSide side;
  final GlazeAlign align;
  final double sideOffset;
  final double alignOffset;
  final double collisionPadding;
  final TextDirection direction;
  final bool matchAnchorWidth;

  /// Reports the resolved placement (side and origin for the enter motion).
  final ValueChanged<GlazePlacement>? onPlaced;

  /// The child may be as tall as the room beside the anchor on its side (UI
  /// SDK's `--available-height`), the larger of the side and its opposite,
  /// where a flip would put it; a popup to the left or right may span the
  /// area's height.
  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    final area = (Offset.zero & constraints.biggest).deflate(collisionPadding);
    final vertical = side == GlazeSide.top || side == GlazeSide.bottom;
    final above = anchor.top - area.top - sideOffset;
    final below = area.bottom - anchor.bottom - sideOffset;
    final available = vertical ? math.max(0.0, math.max(above, below)) : area.height;
    return BoxConstraints(
      minWidth: matchAnchorWidth ? math.min(anchor.width, area.width) : 0,
      maxWidth: area.width,
      maxHeight: math.min(area.height, available),
    );
  }

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final p = glazePlace(
      anchor: anchor,
      size: childSize,
      bounds: Offset.zero & size,
      side: side,
      align: align,
      sideOffset: sideOffset,
      alignOffset: alignOffset,
      collisionPadding: collisionPadding,
      direction: direction,
    );
    onPlaced?.call(p);
    return p.offset;
  }

  @override
  bool shouldRelayout(GlazePopupLayout old) =>
      old.anchor != anchor ||
      old.side != side ||
      old.align != align ||
      old.sideOffset != sideOffset ||
      old.alignOffset != alignOffset ||
      old.collisionPadding != collisionPadding ||
      old.direction != direction ||
      old.matchAnchorWidth != matchAnchorWidth;
}
