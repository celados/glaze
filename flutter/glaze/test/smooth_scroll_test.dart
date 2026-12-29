import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

const _size = Size(200, 200);

Widget _list(ScrollController controller, {Axis axis = Axis.vertical}) => SizedBox.fromSize(
  size: _size,
  child: ListView.builder(
    controller: controller,
    scrollDirection: axis,
    itemCount: 100,
    itemExtent: 50,
    itemBuilder: (context, i) => Text('$i'),
  ),
);

Future<void> _tick(
  WidgetTester tester,
  double dy, {
  PointerDeviceKind kind = PointerDeviceKind.mouse,
  Duration timeStamp = Duration.zero,
}) async {
  final pointer = TestPointer(1, kind);
  await tester.sendEventToBinding(pointer.hover(const Offset(100, 100)));
  await tester.sendEventToBinding(pointer.scroll(Offset(0, dy), timeStamp: timeStamp));
}

/// An outer list (200 tall) whose first child is an inner list (100 tall, 20
/// rows of 50, so 900 of scroll) under the pointer.
Future<ScrollController> _nested(WidgetTester tester, ScrollController outer) async {
  final inner = ScrollController();
  addTearDown(inner.dispose);
  await pumpGlaze(
    tester,
    SizedBox.fromSize(
      size: _size,
      child: ListView(
        controller: outer,
        children: [
          SizedBox(
            height: 100,
            child: ListView.builder(
              controller: inner,
              itemCount: 20,
              itemExtent: 50,
              itemBuilder: (_, i) => Text('$i'),
            ),
          ),
          const SizedBox(height: 600),
        ],
      ),
    ),
    size: _size,
  );
  return inner;
}

void main() {
  late ScrollController controller;
  setUp(() => controller = ScrollController());
  tearDown(() => controller.dispose());

  testWidgets('wheel ticks glide and accumulate to the summed target', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 40);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    expect(controller.offset, inExclusiveRange(0, 40), reason: 'gliding, not stepped');
    await _tick(tester, 40);
    await tester.pump(const Duration(milliseconds: 16));
    await _tick(tester, 40);
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpAndSettle();
    // Retargeted, not queued: one glide to 120.
    expect(controller.offset, closeTo(120, 0.01));
    await _tick(tester, -30);
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(90, 0.01));
  });

  testWidgets('the glide is clamped to the extents', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    final max = controller.position.maxScrollExtent;
    await _tick(tester, 1e7);
    await tester.pumpAndSettle();
    expect(controller.offset, max);
    await _tick(tester, 1e7);
    await tester.pumpAndSettle();
    expect(controller.offset, max);
    await _tick(tester, -1e7);
    await tester.pumpAndSettle();
    expect(controller.offset, 0);
    await _tick(tester, -40);
    await tester.pumpAndSettle();
    expect(controller.offset, 0);
  });

  testWidgets('the glide is frame-rate independent', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 400);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 96));
    final slow = controller.offset;
    controller.jumpTo(0);
    await tester.pumpAndSettle();
    await _tick(tester, 400);
    await tester.pump();
    for (var i = 0; i < 6; i++) {
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(controller.offset, closeTo(slow, slow * 0.08));
  });

  testWidgets('a horizontal scrollable glides along its axis', (tester) async {
    await pumpGlaze(tester, _list(controller, axis: Axis.horizontal), size: _size);
    final pointer = TestPointer(1, PointerDeviceKind.mouse);
    await tester.sendEventToBinding(pointer.hover(const Offset(100, 100)));
    await tester.sendEventToBinding(pointer.scroll(const Offset(60, 0)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    expect(controller.offset, inExclusiveRange(0, 60));
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(60, 0.01));
  });

  testWidgets('trackpad pan-zoom is not smoothed', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    final pointer = TestPointer(1, PointerDeviceKind.trackpad);
    await tester.sendEventToBinding(pointer.panZoomStart(const Offset(100, 100)));
    await tester.sendEventToBinding(pointer.panZoomUpdate(const Offset(100, 100), pan: const Offset(0, -100)));
    await tester.pump();
    // The recognizer takes its slop first: only the offset's own steps matter.
    final first = controller.offset;
    expect(first, greaterThan(0), reason: 'at once, as Flutter does it');
    expect(tester.binding.transientCallbackCount, 0, reason: 'no glide ticker');
    await tester.sendEventToBinding(pointer.panZoomUpdate(const Offset(100, 100), pan: const Offset(0, -130)));
    await tester.pump();
    expect(controller.offset, closeTo(first * 1.3, 0.01), reason: 'the pan, applied whole');
    expect(tester.binding.transientCallbackCount, 0);
    await tester.sendEventToBinding(pointer.panZoomEnd());
  });

  testWidgets('a tick from a device other than a mouse is not smoothed', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 40, kind: PointerDeviceKind.trackpad);
    await tester.pump();
    expect(controller.offset, 40);
  });

  testWidgets('reduced motion scrolls instantly', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size, reducedMotion: true);
    await _tick(tester, 40);
    await tester.pump();
    expect(controller.offset, 40);
    expect(tester.binding.transientCallbackCount, 0);
  });

  testWidgets('GlazeTheme(scrollBehavior: null) leaves the stepping wheel', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    expect(find.byType(GlazeSmoothWheel), findsOneWidget);
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: GlazeTheme(
          data: GlazeThemeData(mode: GlazeMode.light),
          scrollBehavior: null,
          child: _list(controller),
        ),
      ),
    );
    expect(find.byType(GlazeSmoothWheel), findsNothing);
    await _tick(tester, 40);
    await tester.pump();
    expect(controller.offset, 40);
  });

  testWidgets('jumpTo and animateTo take over from a glide', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 400);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    controller.jumpTo(10);
    await tester.pumpAndSettle();
    expect(controller.offset, 10);
    await _tick(tester, 400);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    unawaited(controller.animateTo(0, duration: const Duration(milliseconds: 200), curve: Curves.linear));
    await tester.pumpAndSettle();
    expect(controller.offset, 0);
  });

  testWidgets('a layout correction shifts the glide; it does not end it', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 400);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    // What a lazy list does when an item above measures 30 px taller than
    // estimated: the viewport corrects the offset, no listener is told.
    controller.position.correctBy(30);
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(430, 0.01));
  });

  testWidgets('disposing a scrollable mid-glide is clean', (tester) async {
    await pumpGlaze(tester, _list(controller), size: _size);
    await _tick(tester, 400);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    expect(tester.binding.transientCallbackCount, greaterThan(0));
    await tester.pumpWidget(const SizedBox());
    expect(tester.binding.transientCallbackCount, 0);
    await tester.pump(const Duration(seconds: 1));
    expect(tester.takeException(), isNull);
  });

  testWidgets('an inner scrollable that can scroll takes the tick; at its end the outer does', (tester) async {
    final inner = await _nested(tester, controller);
    await _tick(tester, 60);
    await tester.pumpAndSettle();
    expect(inner.offset, closeTo(60, 0.01));
    expect(controller.offset, 0);
    inner.jumpTo(inner.position.maxScrollExtent);
    // A new run (the wheel rested): the tick at the inner end goes outward.
    await _tick(tester, 60, timeStamp: const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(60, 0.01));
  });

  testWidgets('a fast run stays with the inner scrollable while its glide runs to the end (wheel latching)', (
    tester,
  ) async {
    final inner = await _nested(tester, controller);
    var t = Duration.zero;
    // 16 ticks of 100 every 16ms: the inner target passes its end (900)
    // long before its glide gets there.
    for (var i = 0; i < 16; i++) {
      t += const Duration(milliseconds: 16);
      await _tick(tester, 100, timeStamp: t);
      await tester.pump(const Duration(milliseconds: 16));
      expect(controller.offset, 0, reason: 'tick $i: the page never moves mid-run');
    }
    await tester.pumpAndSettle();
    expect(inner.offset, inner.position.maxScrollExtent);
    expect(controller.offset, 0);
    // The run goes on at the end: still the inner's, spent.
    await _tick(tester, 100, timeStamp: t + const Duration(milliseconds: 100));
    await tester.pumpAndSettle();
    expect(controller.offset, 0);
    // After a rest, the next run chains outward.
    await _tick(tester, 100, timeStamp: t + const Duration(seconds: 2));
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(100, 0.01));
  });

  testWidgets('a run that starts at the inner end goes to the outer one', (tester) async {
    final inner = await _nested(tester, controller);
    inner.jumpTo(inner.position.maxScrollExtent);
    await _tick(tester, 60, timeStamp: const Duration(seconds: 5));
    await tester.pumpAndSettle();
    expect(controller.offset, closeTo(60, 0.01));
    expect(inner.offset, inner.position.maxScrollExtent);
  });
}
