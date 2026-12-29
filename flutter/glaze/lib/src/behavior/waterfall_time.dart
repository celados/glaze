// Ported from vercel-labs/ui (UI SDK) packages/core/src/components/waterfall/
// waterfall-time.ts (spanRange, percentAt, spanPlacement, tickTimes,
// formatTime, waterfallTicks), commit b4dbe88209ecf4dc555225f630268095f510ad49,
// Apache-2.0; see NOTICE.
// Changed: spans are [TimeSpan]s; a placement is a record; `format` is a
// function of the milliseconds (UI SDK also takes Intl.NumberFormat options,
// which Dart's core libraries do not have); the default format writes English
// units ("340 ms", "1.25 sec", "1.5 min") with grouping and no locale
// parameter; the base-10 logarithm snaps to an integer where the quotient of
// natural logarithms is off by a rounding error (Math.log10 is exact for
// powers of ten, `log(x) / ln10` is not).
import 'dart:math' as math;

/// A stretch of time: [start] and [duration] in milliseconds, and the spans it
/// started.
abstract interface class TimeSpan {
  double get start;
  double get duration;
  List<TimeSpan> get children;
}

/// A time range `(start, end)` in milliseconds.
typedef TimeRange = (double, double);

/// One tick of the axis: its time, the text it shows, and where it sits on the
/// axis, from 0 to 100.
final class WaterfallTickData {
  const WaterfallTickData(this.time, this.label, this.position);

  /// The moment it marks, in milliseconds.
  final double time;

  /// The time as the waterfall's `format` shows it.
  final String label;

  /// Where it sits between the range's start and end, from 0 to 100.
  final double position;

  @override
  bool operator ==(Object other) =>
      other is WaterfallTickData && other.time == time && other.label == label && other.position == position;

  @override
  int get hashCode => Object.hash(time, label, position);

  @override
  String toString() => 'WaterfallTickData($time, "$label", $position)';
}

/// The range from the earliest start to the latest end of [items] and the
/// spans they started; `(0, 0)` for none.
TimeRange spanRange(Iterable<TimeSpan> items) {
  var start = double.infinity;
  var end = double.negativeInfinity;
  void visit(Iterable<TimeSpan> list) {
    for (final item in list) {
      start = math.min(start, item.start);
      end = math.max(end, item.start + math.max(0, item.duration));
      visit(item.children);
    }
  }

  visit(items);
  return start.isFinite ? (start, end) : (0, 0);
}

double _round(double percent) => (percent * 1e4).roundToDouble() / 1e4;

double _clamp(double v, double lo, double hi) => v < lo ? lo : (v > hi ? hi : v);

/// Where [time] sits in [range], 0 to 100, clamped to its edges; 0 for an empty
/// range.
double percentAt(double time, TimeRange range) {
  final (start, end) = range;
  return end > start ? _round((_clamp(time, start, end) - start) / (end - start) * 100) : 0;
}

/// Where [span] starts and how much of [range] it covers, as percentages,
/// clamped to the range's edges. A span outside the range has size 0.
({double start, double size}) spanPlacement(TimeSpan span, TimeRange range) {
  final start = percentAt(span.start, range);
  final end = percentAt(span.start + math.max(0, span.duration), range);
  return (start: start, size: _round(end - start));
}

// Math.log10, exact where the quotient of natural logarithms is a hair off an
// integer.
double _log10(double x) {
  final q = math.log(x) / math.ln10;
  final r = q.roundToDouble();
  return (q - r).abs() < 1e-12 ? r : q;
}

double _tenTo(int power) => math.pow(10, power).toDouble();

double _tickStep(double span, int max) {
  final rough = span / (max + 1);
  final power = _tenTo(_log10(rough).floor());
  for (final factor in const [1, 2, 5, 10]) {
    if (factor * power >= rough) return factor * power;
  }
  return 10 * power;
}

/// The round times of [range] to put ticks on, at most [max] of them, a step
/// of 1, 2 or 5 times a power of ten apart.
List<double> tickTimes(TimeRange range, int max) {
  final (start, end) = range;
  if (!(end > start) || max < 1) return [start];
  final step = _tickStep(end - start, max);
  final digits = math.min(20, math.max(0, -_log10(step).floor()));
  final times = <double>[];
  for (var time = (start / step).ceil() * step; time <= end - step + step * 1e-9 && times.length < max; time += step) {
    times.add(double.parse(time.toStringAsFixed(digits)));
  }
  final first = (start / step).ceil() * step;
  return times.isEmpty && first <= end ? [first] : times;
}

int _stepDigits(double step) => math.min(6, math.max(0, (-_log10(step) - 1e-9).ceil()));

/// [value] with at most [maxFractionDigits] decimals, trailing zeros dropped,
/// the integer part grouped by thousands (`1,234.5`).
String _number(double value, int maxFractionDigits) {
  var text = value.toStringAsFixed(maxFractionDigits);
  if (text.contains('.')) text = text.replaceFirst(RegExp(r'\.?0+$'), '');
  if (text == '-0') text = '0';
  final negative = text.startsWith('-');
  final unsigned = negative ? text.substring(1) : text;
  final dot = unsigned.indexOf('.');
  final whole = dot == -1 ? unsigned : unsigned.substring(0, dot);
  final grouped = whole.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return '${negative ? '-' : ''}$grouped${dot == -1 ? '' : unsigned.substring(dot)}';
}

/// [time] as text: [format] when given, else milliseconds, seconds or minutes
/// by the size of [scale] (the time itself by default), with the decimals a
/// tick [step] apart from its neighbours needs (`340 ms`, `1.25 sec`,
/// `1.5 min`).
String formatTime(double time, {String Function(double ms)? format, double? scale, double? step}) {
  if (format != null) return format(time);
  final size = (scale ?? time).abs();
  final (unit, ms, digits) = size < 1e3
      ? ('ms', 1.0, time.abs() < 10 ? 1 : 0)
      : size < 6e4
      ? ('sec', 1e3, 2)
      : ('min', 6e4, 1);
  final fraction = math.max(digits, step != null && step > 0 ? _stepDigits(step / ms) : 0);
  return '${_number(time / ms, fraction)} $unit';
}

/// The ticks of [range]: at most [max], on round times, labelled by
/// [format] or the default, each with its position on the axis.
List<WaterfallTickData> waterfallTicks(TimeRange range, int max, {String Function(double ms)? format}) {
  final scale = math.max(range.$1.abs(), range.$2.abs());
  final step = _tickStep(range.$2 - range.$1, max);
  return [
    for (final time in tickTimes(range, max))
      WaterfallTickData(time, formatTime(time, format: format, scale: scale, step: step), percentAt(time, range)),
  ];
}
