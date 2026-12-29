// Ported from vercel-labs/ui packages/core/src/foundation/motion/snap-points.ts
// at b4dbe88209ecf4dc555225f630268095f510ad49 (Apache-2.0, see NOTICE).
// `rem` is not ported: Flutter lays out in logical px with no root font size.

/// A place the sheet can rest, measured from the edge it comes from.
sealed class SnapPoint {
  const SnapPoint();

  /// UI SDK's number rule: up to 1 is a fraction of the container along the
  /// sheet's axis, larger is pixels.
  factory SnapPoint.of(double value) => value <= 1 ? SnapFraction(value) : SnapPixels(value);

  /// A fraction of the container (0.4 is 40%).
  const factory SnapPoint.fraction(double fraction) = SnapFraction;

  /// Logical pixels from the edge.
  const factory SnapPoint.pixels(double pixels) = SnapPixels;

  /// The sheet's own size.
  static const SnapPoint content = SnapContent._();

  /// The id the machine uses: the snap point as UI SDK writes it.
  String get id;

  double _extent(double container, double content);
}

final class SnapFraction extends SnapPoint {
  const SnapFraction(this.fraction);
  final double fraction;
  @override
  String get id => _number(fraction);
  @override
  double _extent(double container, double content) => fraction * container;
  @override
  bool operator ==(Object other) => other is SnapFraction && other.fraction == fraction;
  @override
  int get hashCode => Object.hash(SnapFraction, fraction);
  @override
  String toString() => 'SnapPoint($id)';
}

final class SnapPixels extends SnapPoint {
  const SnapPixels(this.pixels);
  final double pixels;
  @override
  String get id => '${_number(pixels)}px';
  @override
  double _extent(double container, double content) => pixels;
  @override
  bool operator ==(Object other) => other is SnapPixels && other.pixels == pixels;
  @override
  int get hashCode => Object.hash(SnapPixels, pixels);
  @override
  String toString() => 'SnapPoint($id)';
}

final class SnapContent extends SnapPoint {
  const SnapContent._();
  @override
  String get id => 'content';
  @override
  double _extent(double container, double content) => content;
  @override
  String toString() => 'SnapPoint.content';
}

String _number(double v) => v == v.roundToDouble() ? v.toInt().toString() : v.toString();

/// A snap point resolved to an extent. Points within 1px of each other share
/// one entry.
final class ResolvedSnapPoint {
  ResolvedSnapPoint._(this.point, this.extent, this.ids, this._index);

  /// The snap point as written (the later of merged ones), which callbacks report.
  SnapPoint point;

  /// px from the attached edge.
  double extent;

  /// Every snap point merged into this one, as ids.
  final List<String> ids;
  int _index;

  String get id => point.id;

  @override
  String toString() => 'ResolvedSnapPoint($id, $extent)';
}

/// Resolves [points] to ascending extents. [container] is the space along the
/// axis and [content] the sheet's own size, which caps every point. Points
/// within 1px merge, and the one written later names the entry, so
/// `content` equal to `1` on a short screen leaves no dead snap point.
List<ResolvedSnapPoint> resolveSnapPoints(
  List<SnapPoint> points, {
  required double container,
  required double content,
}) {
  final measured =
      [
        for (var i = 0; i < points.length; i++)
          (point: points[i], index: i, extent: _min(points[i]._extent(container, content), content)),
      ].where((p) => p.extent > 0).toList()..sort((a, b) {
        final byExtent = a.extent.compareTo(b.extent);
        return byExtent != 0 ? byExtent : a.index - b.index;
      });
  final resolved = <ResolvedSnapPoint>[];
  for (final p in measured) {
    final previous = resolved.isEmpty ? null : resolved.last;
    if (previous != null && p.extent - previous.extent < 1) {
      previous.ids.add(p.point.id);
      if (p.index > previous._index) {
        previous
          ..point = p.point
          ..ids.remove(p.point.id)
          ..ids.add(p.point.id)
          .._index = p.index;
      }
      previous.extent = _max(previous.extent, p.extent);
      continue;
    }
    resolved.add(ResolvedSnapPoint._(p.point, (p.extent * 100).round() / 100, [p.point.id], p.index));
  }
  return resolved;
}

double _min(double a, double b) => a < b ? a : b;
double _max(double a, double b) => a > b ? a : b;

/// The index of the resolved entry [point] merged into, or -1.
int findSnapIndex(List<ResolvedSnapPoint> resolved, SnapPoint? point) {
  if (point == null) return -1;
  return resolved.indexWhere((entry) => entry.ids.contains(point.id));
}

/// Whether [point] is at or below [limit], like a sheet resting where the
/// page stays usable.
bool isAtOrBelow(List<ResolvedSnapPoint> resolved, SnapPoint? point, SnapPoint? limit) {
  final below = findSnapIndex(resolved, limit);
  final index = findSnapIndex(resolved, point);
  return below >= 0 && index >= 0 && index <= below;
}
