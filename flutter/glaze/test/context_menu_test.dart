import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

const _size = Size(640, 360);

List<GlazeMenuEntry> _items(List<String> log) => [
  GlazeMenuItem(label: 'Copy address', shortcut: '⌘C', onSelect: () => log.add('copy')),
  GlazeMenuItem(label: 'Probe again', onSelect: () => log.add('probe')),
  const GlazeMenuSeparator(),
  GlazeMenuItem(label: 'Remove', destructive: true, onSelect: () => log.add('remove')),
];

/// The page: a row with a context menu inside an overlay the golden sees.
Widget _page(List<String> log, FocusNode focus) => SizedBox(
  width: _size.width,
  height: _size.height,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Padding(
          padding: const EdgeInsets.all(24),
          child: Align(
            alignment: Alignment.topLeft,
            child: GlazeContextMenu(
              items: _items(log),
              child: GlazeButton(
                key: const ValueKey('row'),
                label: 'Tokyo 03 · 42 ms',
                variant: GlazeButtonVariant.tertiary,
                focusNode: focus,
                onPressed: () => log.add('press'),
              ),
            ),
          ),
        ),
      ),
    ],
  ),
);

Future<void> _rightClick(WidgetTester tester, Offset at) async {
  final mouse = await tester.startGesture(at, kind: PointerDeviceKind.mouse, buttons: kSecondaryMouseButton);
  await mouse.up();
  await tester.pumpAndSettle();
}

void main() {
  setUp(GlazeModality.reset);

  testWidgets('a secondary click opens the menu at the pointer; a choice runs and closes it', (tester) async {
    final log = <String>[];
    final focus = FocusNode();
    addTearDown(focus.dispose);
    await pumpGlaze(tester, _page(log, focus), size: _size);
    focus.requestFocus();
    await tester.pump();
    final row = tester.getRect(find.byKey(const ValueKey('row')));
    final at = row.center + const Offset(20, 0);
    await _rightClick(tester, at);
    expect(find.text('Copy address'), findsOneWidget);
    expect(log, isEmpty, reason: 'a secondary click does not press the row');
    // Below and after the point.
    final first = tester.getRect(find.text('Copy address'));
    expect(first.top, greaterThan(at.dy));
    expect(first.left, greaterThan(at.dx));
    expect(first.left - at.dx, lessThan(40 * 2));

    await tester.tap(find.text('Probe again'));
    await tester.pumpAndSettle();
    expect(log, ['probe']);
    expect(find.text('Copy address'), findsNothing);
    expect(tester.binding.hasScheduledFrame, isFalse);
  });

  testWidgets('keys work in it; Escape closes and focus returns to what had it', (tester) async {
    final log = <String>[];
    final focus = FocusNode();
    addTearDown(focus.dispose);
    await pumpGlaze(tester, _page(log, focus), size: _size);
    focus.requestFocus();
    await tester.pump();
    await _rightClick(tester, tester.getCenter(find.byKey(const ValueKey('row'))));
    expect(focus.hasFocus, isFalse, reason: 'focus moves into the menu');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(find.text('Copy address'), findsNothing);
    expect(focus.hasPrimaryFocus, isTrue);
  });

  testWidgets('a primary click passes through to the child', (tester) async {
    final log = <String>[];
    final focus = FocusNode();
    addTearDown(focus.dispose);
    await pumpGlaze(tester, _page(log, focus), size: _size);
    await tester.tap(find.byKey(const ValueKey('row')));
    await tester.pumpAndSettle();
    expect(log, ['press']);
    expect(find.text('Copy address'), findsNothing);
  });

  testWidgets('showGlazeMenuAt opens at a point and completes when it has left', (tester) async {
    final log = <String>[];
    await pumpGlaze(tester, const SizedBox(width: 600, height: 300), size: _size);
    final context = tester.element(find.byType(SizedBox).first);
    var done = false;
    unawaited(showGlazeMenuAt(context, const Offset(200, 120), items: _items(log)).then((_) => done = true));
    await tester.pumpAndSettle();
    expect(find.text('Remove'), findsOneWidget);
    await tester.tap(find.text('Remove'));
    await tester.pumpAndSettle();
    expect(log, ['remove']);
    expect(done, isTrue);
    expect(find.text('Remove'), findsNothing);
  });

  for (final mode in modes) {
    testWidgets('golden: a context menu (${mode.name})', (tester) async {
      final focus = FocusNode();
      addTearDown(focus.dispose);
      await pumpGlaze(tester, _page([], focus), size: _size, mode: mode);
      await _rightClick(tester, tester.getCenter(find.byKey(const ValueKey('row'))));
      await expectGolden(tester, 'menu/context-${mode.name}');
    });
  }
}
