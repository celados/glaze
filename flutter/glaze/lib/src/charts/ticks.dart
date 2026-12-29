import 'dart:math' as math;

/// D3's 1/2/5 decimal ticks, inclusive of nice endpoints.
List<double> niceTicks(double low, double high, [int count = 5]) {
  if (count <= 0 || !low.isFinite || !high.isFinite) return [];
  if (high < low) return niceTicks(high, low, count).reversed.toList();
  if (low == high) return [low];
  final raw = (high - low) / count;
  final power = (math.log(raw) / math.ln10).floor();
  final unit = math.pow(10, power).toDouble();
  final error = raw / unit;
  final factor = error >= math.sqrt(50)
      ? 10
      : error >= math.sqrt(10)
      ? 5
      : error >= math.sqrt(2)
      ? 2
      : 1;
  final reciprocal = math.pow(10, -power) / factor;
  final step = unit * factor;
  double index(double v) => power < 0 ? v * reciprocal : v / step;
  double value(int i) => power < 0 ? i / reciprocal : i * step;
  var first = index(low).round();
  var last = index(high).round();
  if (value(first) < low) first++;
  if (value(last) > high) last--;
  if (last < first && count == 1) return niceTicks(low, high, 2);
  return [for (var i = first; i <= last; i++) value(i)];
}
