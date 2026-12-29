// Ported from vercel-labs/ui (UI SDK) packages/core/test/waterfall.test.ts
// ("time axis"), commit b4dbe88209ecf4dc555225f630268095f510ad49,
// Apache-2.0; see NOTICE. Changed: the cases that read a span's range and
// ticks are Dart values; "ticks a step apart" and the formats are checked
// against this port's English-only formatting (no locale argument); a few
// cases are added for the formatting and the logarithm the port had to write
// itself.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';

class _Span implements TimeSpan {
  const _Span(this.start, this.duration, [this.children = const []]);
  @override
  final double start;
  @override
  final double duration;
  @override
  final List<_Span> children;
}

final items = [
  _Span(0, 1000, [
    const _Span(100, 200),
    _Span(100, 500, [const _Span(600, 300)]),
  ]),
  const _Span(1000, 1000),
];

void main() {
  test('the range runs from the earliest start to the latest end', () {
    expect(spanRange(items), (0.0, 2000.0));
    expect(spanRange(const []), (0.0, 0.0));
  });

  test('a span is placed as a share of the range, clamped to its edges', () {
    expect(spanPlacement(const _Span(500, 500), (0, 2000)), (start: 25.0, size: 25.0));
    expect(spanPlacement(const _Span(0, 1000), (500, 1500)), (start: 0.0, size: 50.0));
    expect(spanPlacement(const _Span(3000, 10), (0, 2000)), (start: 100.0, size: 0.0));
  });

  test('a percentage of an empty range is 0', () {
    expect(percentAt(5, (3, 3)), 0);
    expect(percentAt(-1, (0, 10)), 0);
    expect(percentAt(99, (0, 10)), 100);
  });

  test('ticks a step apart read differently, however late the range', () {
    List<String> labels((double, double) range) => [for (final t in waterfallTicks(range, 6)) t.label];
    expect(labels((5000, 5004)), ['5 sec', '5.001 sec', '5.002 sec', '5.003 sec']);
    expect(labels((120000, 120050)), ['2 min', '2.0002 min', '2.0003 min', '2.0005 min', '2.0007 min']);
  });

  test('ticks fall on round times and never pass the limit', () {
    expect(tickTimes((0, 2000), 6), [0, 500, 1000, 1500]);
    expect(tickTimes((0, 1), 6), [0, 0.2, 0.4, 0.6, 0.8]);
    expect(tickTimes((120, 980), 4), [200, 400, 600]);
    expect(tickTimes((120, 980), 2), [500]);
    expect(tickTimes((0, 820), 6), [0, 200, 400, 600]);
    expect(tickTimes((0, 920), 6), [0, 200, 400, 600]);
    for (final max in [2, 3, 5, 8]) {
      expect(tickTimes((0, 12345), max).length, lessThanOrEqualTo(max));
    }
  });

  test('an empty range or no room has one tick, at its start', () {
    expect(tickTimes((10, 10), 5), [10]);
    expect(tickTimes((0, 100), 0), [0]);
  });

  test('times read in milliseconds, seconds or minutes', () {
    expect(formatTime(340), '340 ms');
    expect(formatTime(1250), '1.25 sec');
    expect(formatTime(90000), '1.5 min');
    expect(formatTime(500, scale: 2000), '0.5 sec');
    expect(formatTime(5, format: (ms) => '${ms.toInt()}ms'), '5ms');
  });

  test('the formatting the port writes itself: one decimal under 10 ms, grouping, no negative zero', () {
    expect(formatTime(5), '5 ms');
    expect(formatTime(5.25), '5.3 ms');
    expect(formatTime(0.04), '0 ms');
    expect(formatTime(7200000), '120 min');
    expect(formatTime(60000 * 1234.5), '1,234.5 min');
    expect(formatTime(-0.02), '0 ms');
  });

  test('ticks on powers of ten do not fall to the step below', () {
    // log(1000) / ln10 is 2.9999999999999996: the step must still be 100.
    expect(tickTimes((0, 700), 6), [0, 100, 200, 300, 400, 500]);
    expect(tickTimes((0, 1000), 9), [0, 100, 200, 300, 400, 500, 600, 700, 800]);
  });
}
