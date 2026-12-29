import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/charts.dart';
import 'package:glaze/glaze.dart';

Widget _scene({
  List<num?> values = const [10, 50, 100, 0, 25, 80],
  int? now = 2,
  List<String>? labels,
  double? maxValue = 100,
  ChartRelease release = ChartRelease.clear,
  bool holdToScrub = false,
  bool reduce = false,
  ChartPinController? pinController,
  ValueChanged<HourBarDatum?>? onActiveChanged,
}) => MediaQuery(
  data: MediaQueryData(disableAnimations: reduce),
  child: Directionality(
    textDirection: TextDirection.ltr,
    child: GlazeTheme(
      data: GlazeThemeData.light(),
      child: TapRegionSurface(
        child: Stack(
          children: [
            const Positioned.fill(child: ColoredBox(color: Color(0x00000000))),
            Center(
              child: SizedBox(
                width: 240,
                child: GlazeHourBars(
                  values: values,
                  now: now,
                  labels: labels,
                  maxValue: maxValue,
                  release: release,
                  holdToScrub: holdToScrub,
                  pinController: pinController,
                  onActiveChanged: onActiveChanged,
                  formatValue: (v) => '${v.toStringAsFixed(0)} MB',
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  ),
);

List<RRect> _drawnBars(WidgetTester tester) {
  final finder = find.descendant(of: find.byType(GlazeHourBars), matching: find.byType(CustomPaint)).first;
  final canvas = TestRecordingCanvas();
  tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
  return [
    for (final call in canvas.invocations)
      if (call.invocation.memberName == #drawRRect) call.invocation.positionalArguments.first as RRect,
  ];
}

void main() {
  test('layoutHourBars uses BandScale.withGap, preserves 0-100 contract, and skips missing', () {
    const size = Size(240, 56);
    final bars = layoutHourBars(const [0, 50, 100, null, double.nan], size, now: 1, maxValue: 100);
    final band = BandScale.withGap(5, 0, 240, gap: 3);
    expect(bars, hasLength(5));
    // Zero draws minBarHeight = 2.
    expect(bars[0].missing, isFalse);
    expect(bars[0].rect.left, closeTo(band.at(0), 1e-9));
    expect(bars[0].rect.width, closeTo(band.width, 1e-9));
    expect(bars[0].rect.height, closeTo(2, 1e-9));
    // 50 / 100 -> half height, marked current.
    expect(bars[1].isCurrent, isTrue);
    expect(bars[1].rect.height, closeTo(28, 1e-9));
    // 100 -> full height.
    expect(bars[2].rect.height, closeTo(56, 1e-9));
    // Null and NaN are missing (zero height, never drawn as a 2px zero bar).
    expect(bars[3].missing, isTrue);
    expect(bars[3].rect.height, 0);
    expect(bars[4].missing, isTrue);
    expect(bars[4].rect.height, 0);

    // Auto-scales to peak when maxValue is null.
    final auto = layoutHourBars(const [500, 2000, 1000], size);
    expect(auto[0].rect.height, closeTo(14, 1e-9));
    expect(auto[1].rect.height, closeTo(56, 1e-9));
    expect(auto[2].rect.height, closeTo(28, 1e-9));
  });

  testWidgets('entrance and update springs settle; missing bars are omitted from canvas', (tester) async {
    await tester.pumpWidget(_scene(values: const [20, null, 100]));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    final initial = _drawnBars(tester);
    // Only 2 non-missing bars drawn; both start at baseline (minBarHeight = 2).
    expect(initial, hasLength(2));
    expect(initial.last.height, closeTo(2, .05));

    await tester.pumpAndSettle();
    final settled = _drawnBars(tester);
    expect(settled.last.height, closeTo(56, .05));

    await tester.pumpWidget(_scene(values: const [20, null, 50]));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pump(const Duration(milliseconds: 60));
    final movingH = _drawnBars(tester).last.height;
    expect(movingH, inExclusiveRange(28, 56));
    await tester.pumpAndSettle();
    expect(_drawnBars(tester).last.height, closeTo(28, .05));
  });

  testWidgets('desktop hover reads bar, flips tooltip at edge, click pins, Esc / re-click unpins', (tester) async {
    final events = <HourBarDatum?>[];
    await tester.pumpWidget(
      _scene(labels: const ['00:00', '01:00 PDT', '01:00 PST', '02:00', '03:00', '04:00'], onActiveChanged: events.add),
    );
    await tester.pumpAndSettle();

    final rect = tester.getRect(find.byType(GlazeHourBars));
    final band = BandScale.withGap(6, 0, rect.width, gap: 3);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: rect.topLeft + Offset(band.center(2), 12));
    await tester.pumpAndSettle();

    expect(events.last, isNotNull);
    expect(events.last!.index, 2);
    expect(events.last!.label, '01:00 PST');
    expect(events.last!.isCurrent, isTrue);
    expect(events.last!.pinned, isFalse);
    expect(find.text('01:00 PST'), findsOneWidget);
    expect(find.text('100 MB'), findsOneWidget);

    // Moving near the right edge flips the tooltip left of the pointer.
    await mouse.moveTo(rect.topLeft + Offset(rect.width - 2, 12));
    await tester.pumpAndSettle();
    expect(events.last!.index, 5);
    final tip = tester.getRect(find.byType(GlazeChartTooltip));
    expect(tip.right, lessThan(rect.right - 8));
    expect(find.text('04:00'), findsOneWidget);
    expect(find.text('80 MB'), findsOneWidget);

    // Clicking pins the bar so mouse exit leaves it locked.
    await mouse.down(rect.topLeft + Offset(band.center(5), 20));
    await mouse.up();
    await tester.pumpAndSettle();
    expect(events.last!.pinned, isTrue);
    await mouse.removePointer();
    await tester.pumpAndSettle();
    expect(find.byType(GlazeChartTooltip), findsOneWidget);

    // Pressing Escape clears the pin.
    await tester.sendKeyDownEvent(LogicalKeyboardKey.escape);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(events.last, isNull);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // Click to pin again, then click the same bar to unpin.
    final mouse2 = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse2.addPointer(location: rect.topLeft + Offset(band.center(1), 20));
    await tester.pumpAndSettle();
    await mouse2.down(rect.topLeft + Offset(band.center(1), 20));
    await mouse2.up();
    await tester.pumpAndSettle();
    expect(events.last!.index, 1);
    expect(events.last!.pinned, isTrue);
    await mouse2.down(rect.topLeft + Offset(band.center(1), 20));
    await mouse2.up();
    await tester.pumpAndSettle();
    expect(events.last, isNull);
    await mouse2.removePointer();
  });

  testWidgets('touch scrub reports readout without floating tooltip; release clear vs pin', (tester) async {
    // release: clear — lifting finger clears readout, no floating tooltip ever shown.
    final clearEvents = <HourBarDatum?>[];
    await tester.pumpWidget(_scene(release: ChartRelease.clear, onActiveChanged: clearEvents.add));
    await tester.pumpAndSettle();
    final rect = tester.getRect(find.byType(GlazeHourBars));
    final band = BandScale.withGap(6, 0, rect.width, gap: 3);

    final finger = await tester.startGesture(rect.topLeft + Offset(band.center(0), 28));
    await finger.moveTo(rect.topLeft + Offset(band.center(3), 28));
    await tester.pumpAndSettle();
    expect(clearEvents.last, isNotNull);
    expect(clearEvents.last!.index, 3);
    expect(clearEvents.last!.pinned, isFalse);
    // Settled rule: touch never renders a floating tooltip.
    expect(find.byType(GlazeChartTooltip), findsNothing);

    await finger.up();
    await tester.pumpAndSettle();
    expect(clearEvents.last, isNull);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // release: pin — lifting finger locks the read bar; outside tap or controller clears.
    final pinEvents = <HourBarDatum?>[];
    final controller = ChartPinController();
    await tester.pumpWidget(
      _scene(release: ChartRelease.pin, pinController: controller, onActiveChanged: pinEvents.add),
    );
    await tester.pumpAndSettle();

    final finger2 = await tester.startGesture(rect.topLeft + Offset(band.center(1), 28));
    await finger2.moveTo(rect.topLeft + Offset(band.center(4), 28));
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 4);
    expect(pinEvents.last!.pinned, isFalse);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    await finger2.up();
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 4);
    expect(pinEvents.last!.pinned, isTrue);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    // Tapping outside releases the pin.
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    expect(pinEvents.last, isNull);

    // Tap to pin on touch, then release via ChartPinController.clear().
    await tester.tapAt(rect.topLeft + Offset(band.center(2), 28));
    await tester.pumpAndSettle();
    expect(pinEvents.last!.index, 2);
    expect(pinEvents.last!.pinned, isTrue);
    expect(find.byType(GlazeChartTooltip), findsNothing);

    controller.clear();
    await tester.pumpAndSettle();
    expect(pinEvents.last, isNull);
  });

  testWidgets('holdToScrub requires long press and reduced motion snaps without frames', (tester) async {
    final events = <HourBarDatum?>[];
    await tester.pumpWidget(_scene(holdToScrub: true, reduce: true, onActiveChanged: events.add));
    expect(tester.binding.transientCallbackCount, 0);
    final rect = tester.getRect(find.byType(GlazeHourBars));
    final band = BandScale.withGap(6, 0, rect.width, gap: 3);

    // Quick touch before hold timeout does not activate.
    final finger = await tester.startGesture(rect.topLeft + Offset(band.center(0), 28));
    await tester.pump();
    expect(events, isEmpty);

    // Holding past kLongPressTimeout activates scrub with zero animation ticks.
    await tester.pump(kLongPressTimeout + const Duration(milliseconds: 1));
    await finger.moveTo(rect.topLeft + Offset(band.center(4), 28));
    await tester.pump();
    expect(events.last!.index, 4);
    expect(find.byType(GlazeChartTooltip), findsNothing);
    expect(tester.binding.transientCallbackCount, 0);
    await finger.up();
    await tester.pump();
    expect(events.last, isNull);
  });

  testWidgets('indicator rule tracks continuously across scripted hover sweep without freezing', (tester) async {
    await tester.pumpWidget(_scene());
    await tester.pumpAndSettle();

    final rect = tester.getRect(find.byType(GlazeHourBars));
    final band = BandScale.withGap(6, 0, rect.width, gap: 3);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: rect.topLeft + Offset(band.center(0), 28));
    await tester.pump();

    double? readRuleX() {
      final finder = find.descendant(of: find.byType(GlazeHourBars), matching: find.byType(CustomPaint)).at(1);
      final canvas = TestRecordingCanvas();
      tester.widget<CustomPaint>(finder).painter!.paint(canvas, tester.getSize(finder));
      for (final call in canvas.invocations) {
        if (call.invocation.memberName == #drawLine) {
          return (call.invocation.positionalArguments[0] as Offset).dx;
        }
      }
      return null;
    }

    // Sweep continuously from bar 0 to bar 5 at 4 px per 16 ms frame (250 px/s).
    var maxPointerLag = 0.0;
    double lastRuleX = 0;
    for (double px = band.center(0); px <= band.center(5); px += 4) {
      await mouse.moveTo(rect.topLeft + Offset(px, 28));
      await tester.pump(const Duration(milliseconds: 16));
      final rx = readRuleX()!;
      lastRuleX = rx;
      final lag = (px - rx).abs();
      if (lag > maxPointerLag) maxPointerLag = lag;
    }
    // Previously _indicatorX froze at band.center(0) (~18 px) for the entire sweep (~200 px lag).
    // With discrete bar-center targets, pointer lag is bounded by half a band step (~20 px)
    // plus ChartMotion.crosshair steady ramp lag ((30/300)*250 = 25 px).
    expect(lastRuleX, greaterThan(band.center(4)));
    expect(maxPointerLag, lessThan(band.step / 2 + 30.0));

    await mouse.removePointer();
    await tester.pumpAndSettle();
  });
}
