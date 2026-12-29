import 'dart:math' as math;

/// Two-point continuous scale. A collapsed domain maps to the range midpoint.
class ChartScale {
  const ChartScale(this.low, this.high, this.start, this.end, {this.logarithmic = false})
    : assert(!logarithmic || (low > 0 && high > 0));

  final double low;
  final double high;
  final double start;
  final double end;
  final bool logarithmic;

  double _domain(double x) => logarithmic ? math.log(x) : x;

  double map(double x) {
    final a = _domain(low);
    final b = _domain(high);
    return start + (end - start) * (a == b ? 0.5 : (_domain(x) - a) / (b - a));
  }

  double invert(double pixel) {
    final t = start == end ? 0.5 : (pixel - start) / (end - start);
    final v = _domain(low) + t * (_domain(high) - _domain(low));
    return logarithmic ? math.exp(v) : v;
  }
}

/// Time is elapsed UTC milliseconds. Calendar bucket boundaries belong to the caller.
class TimeScale {
  TimeScale(DateTime low, DateTime high, double start, double end)
    : _scale = ChartScale(low.millisecondsSinceEpoch.toDouble(), high.millisecondsSinceEpoch.toDouble(), start, end);

  final ChartScale _scale;

  double map(DateTime t) => _scale.map(t.millisecondsSinceEpoch.toDouble());

  DateTime invert(double pixel) => DateTime.fromMillisecondsSinceEpoch(_scale.invert(pixel).round(), isUtc: true);
}

/// Equal bands, in display order, with optional inner padding (fraction of one step).
class BandScale {
  const BandScale(this.count, this.start, this.end, {this.padding = 0})
    : assert(count >= 0 && start <= end && padding >= 0 && padding <= 1);

  /// Equal bands separated by a fixed pixel [gap] between adjacent bands.
  factory BandScale.withGap(int count, double start, double end, {double gap = 0}) {
    assert(count >= 0 && start <= end && gap >= 0);
    final span = end - start;
    if (count < 2 || span <= 0 || gap <= 0) {
      return BandScale(count, start, end);
    }
    final effectiveGap = math.min(gap, span / (count - 1));
    final padding = (effectiveGap * count / (span + effectiveGap)).clamp(0.0, 1.0);
    return BandScale(count, start, end, padding: padding);
  }

  final int count;
  final double start;
  final double end;
  final double padding;

  double get step => (end - start) / math.max(1, count - padding);
  double get width => step * (1 - padding);
  double at(int index) => start + ((end - start) - step * (count - padding)) / 2 + index * step;
  double center(int index) => at(index) + width / 2;

  /// Nearest band index to [pixel]; exact midpoint ties pick the earlier band.
  int? indexAt(double pixel) {
    if (count == 0) return null;
    if (count == 1 || step <= 0) return 0;
    final rel = (pixel - center(0)) / step;
    if (rel <= 0) return 0;
    if (rel >= count - 1) return count - 1;
    final lo = rel.floor();
    final hi = lo + 1;
    return rel - lo <= hi - rel ? lo : hi;
  }
}
