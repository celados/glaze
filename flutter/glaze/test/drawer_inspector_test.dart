// The drawer mounted in place without a trigger: a non-modal inspector over
// a region of the page (G0-a: controlled mount, returnFocus, initialFocus,
// a width that springs, a back button, a cross-faded body).
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(900, 480);

class _Harness {
  final open = signal(false);
  final width = signal(320.0);
  final item = signal('alpha');
  final backs = <int>[];
  final pagePresses = <String>[];
  final row = FocusNode(debugLabel: 'row');
  final inside = FocusNode(debugLabel: 'inside');

  Widget build({SheetInitialFocus initialFocus = SheetInitialFocus.none, bool back = false}) => SizedBox(
    width: _size.width,
    height: _size.height,
    child: Stack(
      children: [
        Positioned.fill(
          child: Align(
            alignment: Alignment.topLeft,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 8,
                children: [
                  GlazeButton(label: 'Row alpha', focusNode: row, onPressed: () => pagePresses.add('alpha')),
                  GlazeButton(label: 'Row beta', onPressed: () => pagePresses.add('beta')),
                ],
              ),
            ),
          ),
        ),
        Positioned.fill(
          child: Reactive(
            builder: (context) {
              final it = item.value;
              return GlazeDrawer(
                key: const ValueKey('inspector'),
                open: open,
                onOpenChange: writes(open),
                side: GlazeDrawerSide.right,
                modal: false,
                closeOnOutsidePress: false,
                initialFocus: initialFocus,
                returnFocus: row,
                size: width.value,
                title: 'Item $it',
                onBack: back ? () => backs.add(1) : null,
                contentKey: it,
                content: (context) => Column(
                  key: const ValueKey('body'),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: 8,
                  children: [
                    Text('Body $it'),
                    GlazeButton(label: 'Use', focusNode: inside, onPressed: () {}),
                    const Spacer(),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    ),
  );

  void dispose() {
    row.dispose();
    inside.dispose();
  }
}

Future<_Harness> _pump(
  WidgetTester tester, {
  SheetInitialFocus initialFocus = SheetInitialFocus.none,
  bool back = false,
  GlazeMode mode = GlazeMode.light,
}) async {
  final h = _Harness();
  addTearDown(h.dispose);
  await pumpGlaze(
    tester,
    h.build(initialFocus: initialFocus, back: back),
    size: _size,
    mode: mode,
  );
  return h;
}

// pumpGlaze draws the scene at 2x: rects in its logical px.
Rect _local(Rect r) => Rect.fromLTRB(r.left / 2, r.top / 2, r.right / 2, r.bottom / 2);
Rect _body(WidgetTester tester) => _local(tester.getRect(find.byKey(const ValueKey('body'))));
Rect _region(WidgetTester tester) => _local(tester.getRect(find.byKey(const ValueKey('inspector'))));

void main() {
  testWidgets('closed, it builds nothing: no dialog, no scrim, no focus scope', (tester) async {
    await _pump(tester);
    expect(find.byKey(const ValueKey('body')), findsNothing);
    expect(find.bySemanticsLabel('Item alpha'), findsNothing);
    expect(find.byType(FocusScope), findsOneWidget, reason: 'only the harness scope');
  });

  testWidgets('open: flush with the region edge, the page stays live, focus stays on the row', (tester) async {
    final h = await _pump(tester);
    h.row.requestFocus();
    await tester.pump();
    h.open.value = true;
    await settle(tester);
    expect(find.text('Body alpha'), findsOneWidget);
    // The sheet is 320 wide at the region's right edge; its body is 24px in.
    expect(_body(tester).right, closeTo(_region(tester).right - 24, 0.5));
    expect(_body(tester).width, closeTo(320 - 48, 0.5));
    // initialFocus: none — the keyboard stays with the list.
    expect(h.row.hasPrimaryFocus, isTrue);
    // No scrim: a press on the page lands.
    expect(tester.binding.hasScheduledFrame, isFalse, reason: 'nothing ticks at rest');
    await tester.tap(find.text('Row beta'));
    await tester.pump();
    expect(h.pagePresses, ['beta']);
    expect(h.open.value, isTrue, reason: 'an outside press does not close an inspector');
  });

  testWidgets('initialFocus first (the default) moves focus inside', (tester) async {
    final h = await _pump(tester, initialFocus: SheetInitialFocus.first);
    h.open.value = true;
    await settle(tester);
    expect(FocusManager.instance.primaryFocus?.context, isNotNull);
    expect(h.row.hasFocus, isFalse);
  });

  testWidgets('Escape inside closes it and focus returns to returnFocus', (tester) async {
    final h = await _pump(tester);
    h.open.value = true;
    await settle(tester);
    h.inside.requestFocus();
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await settle(tester);
    expect(h.open.value, isFalse);
    expect(h.row.hasPrimaryFocus, isTrue);
    expect(find.byKey(const ValueKey('body')), findsNothing, reason: 'gone once it has left');
  });

  testWidgets('a new size springs, flush with the edge on every frame', (tester) async {
    final h = await _pump(tester);
    h.open.value = true;
    await settle(tester);
    h.width.value = 520;
    await tester.pump();
    final widths = <double>[];
    for (var i = 0; i < 40 && tester.binding.hasScheduledFrame; i++) {
      // Read the frame as it was painted: before the sheet's own post-frame
      // measurement (registered later, during layout) moves the extent on.
      late Rect body, region;
      SchedulerBinding.instance.addPostFrameCallback((_) {
        body = _body(tester);
        region = _region(tester);
      });
      await tester.pump(const Duration(milliseconds: 16));
      widths.add(body.width + 48);
      expect(body.right, closeTo(region.right - 24, 0.5), reason: 'frame $i');
    }
    expect(widths.first, lessThan(520), reason: 'it travels, not jumps');
    expect(widths.toSet().length, greaterThan(3));
    await settle(tester);
    expect(_body(tester).width + 48, closeTo(520, 0.5));
    expect(tester.binding.hasScheduledFrame, isFalse);
  });

  testWidgets('reduced motion: a new size lands at once', (tester) async {
    final h = _Harness();
    addTearDown(h.dispose);
    await pumpGlaze(tester, h.build(), size: _size, reducedMotion: true);
    h.open.value = true;
    await settle(tester);
    h.width.value = 520;
    await tester.pump();
    await tester.pump();
    await tester.pump();
    expect(_body(tester).width + 48, closeTo(520, 0.5));
    expect(_body(tester).right, closeTo(_region(tester).right - 24, 0.5));
  });

  testWidgets('a back button heads a stacked level', (tester) async {
    final h = await _pump(tester, back: true);
    h.open.value = true;
    await settle(tester);
    await tester.tap(find.bySemanticsLabel('Back'));
    await tester.pump();
    expect(h.backs, [1]);
  });

  testWidgets('a new content key cross-fades the body; the sheet stays put', (tester) async {
    final h = await _pump(tester);
    h.open.value = true;
    await settle(tester);
    final before = _region(tester);
    h.item.value = 'beta';
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 40));
    // Both pages mid-fade; only the new one takes input.
    expect(find.text('Body alpha'), findsOneWidget);
    expect(find.text('Body beta'), findsOneWidget);
    await settle(tester);
    expect(find.text('Body alpha'), findsNothing);
    expect(find.text('Body beta'), findsOneWidget);
    expect(_region(tester), before);
    expect(tester.binding.hasScheduledFrame, isFalse);
  });

  for (final mode in modes) {
    testWidgets('golden: an inspector beside the page (${mode.name})', (tester) async {
      final h = await _pump(tester, back: true, mode: mode);
      h.open.value = true;
      await settle(tester);
      await expectGolden(tester, 'drawer/inspector-${mode.name}');
    });
  }
}
