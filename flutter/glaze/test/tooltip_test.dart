import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

Widget _bar({FocusNode? focus}) => Row(
  mainAxisSize: MainAxisSize.min,
  spacing: 8,
  children: [
    GlazeButton.icon(
      icon: iconPanelLeft,
      semanticLabel: 'Show sidebar',
      shortcut: '⌃⌘S',
      focusNode: focus,
      onPressed: () {},
    ),
    GlazeButton.icon(icon: iconSearch, semanticLabel: 'Search', onPressed: () {}),
    GlazeButton.icon(icon: iconX, semanticLabel: 'Quiet', showTooltip: false, onPressed: () {}),
  ],
);

Future<TestGesture> _hover(WidgetTester tester, Finder target) async {
  final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
  addTearDown(mouse.removePointer);
  await mouse.addPointer(location: Offset.zero);
  await mouse.moveTo(tester.getCenter(target));
  await tester.pump();
  return mouse;
}

void main() {
  setUp(GlazeModality.reset);

  testWidgets('a resting pointer opens it after the delay; leaving closes it', (tester) async {
    await pumpGlaze(tester, _bar(), size: const Size(360, 160));
    final mouse = await _hover(tester, find.bySemanticsLabel('Show sidebar'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Show sidebar'), findsNothing);
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
    expect(find.text('Show sidebar'), findsOneWidget);
    expect(find.text('⌃'), findsOneWidget, reason: 'the shortcut caps');
    expect(tester.binding.hasScheduledFrame, isFalse, reason: 'nothing ticks while it rests open');

    // Warm: the next one opens at once, and only one is open.
    await mouse.moveTo(tester.getCenter(find.bySemanticsLabel('Search')));
    await tester.pump();
    await tester.pumpAndSettle();
    expect(find.text('Search'), findsOneWidget);
    expect(find.text('Show sidebar'), findsNothing);

    await mouse.moveTo(const Offset(5, 150));
    await tester.pumpAndSettle();
    expect(find.text('Search'), findsNothing);
  });

  testWidgets('a press closes it and keeps it closed until the pointer leaves', (tester) async {
    await pumpGlaze(tester, _bar(), size: const Size(360, 160));
    final mouse = await _hover(tester, find.bySemanticsLabel('Search'));
    await tester.pump(const Duration(milliseconds: 700));
    await tester.pumpAndSettle();
    expect(find.text('Search'), findsOneWidget);
    await mouse.down(tester.getCenter(find.bySemanticsLabel('Search')));
    await mouse.up();
    await tester.pumpAndSettle();
    expect(find.text('Search'), findsNothing);
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(find.text('Search'), findsNothing);
  });

  testWidgets('keyboard focus opens it at once; Escape closes it', (tester) async {
    final focus = FocusNode();
    addTearDown(focus.dispose);
    await pumpGlaze(tester, _bar(focus: focus), size: const Size(360, 160));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    focus.requestFocus();
    await tester.pump();
    await tester.pumpAndSettle();
    expect(find.text('Show sidebar'), findsOneWidget);
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(find.text('Show sidebar'), findsNothing);
  });

  testWidgets('showTooltip: false never opens; the label is not duplicated in semantics', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(tester, _bar(), size: const Size(360, 160));
    await _hover(tester, find.bySemanticsLabel('Quiet'));
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(find.text('Quiet'), findsNothing);
    expect(tester.getSemantics(find.bySemanticsLabel('Search')).tooltip, isEmpty);
    handle.dispose();
  });

  testWidgets('a plain GlazeTooltip adds its label as the semantic tooltip', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpGlaze(
      tester,
      const GlazeTooltip(label: 'Last probed 2 min ago', child: Text('42 ms')),
      size: const Size(360, 160),
    );
    expect(tester.getSemantics(find.text('42 ms')).tooltip, 'Last probed 2 min ago');
    handle.dispose();
  });

  for (final mode in modes) {
    testWidgets('golden: an icon button with its tooltip and shortcut (${mode.name})', (tester) async {
      // The tooltip shows in the nearest overlay: one inside the golden.
      await pumpGlaze(
        tester,
        SizedBox(
          width: 360,
          height: 160,
          child: Overlay(
            initialEntries: [OverlayEntry(builder: (context) => Center(child: _bar()))],
          ),
        ),
        size: const Size(360, 160),
        mode: mode,
      );
      await _hover(tester, find.bySemanticsLabel('Show sidebar'));
      await tester.pump(const Duration(milliseconds: 700));
      await tester.pumpAndSettle();
      await expectGolden(tester, 'tooltip/icon-button-${mode.name}');
    });
  }
}
