import 'dart:async';

import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(640, 360);

Widget _drawer({
  Signal<bool>? open,
  GlazeDrawerSide side = GlazeDrawerSide.right,
  bool modal = true,
  bool closeOnOutsidePress = true,
  bool dismissible = true,
  bool showClose = false,
  bool? showHandle,
  GlazeChangeCallback<bool, SheetChangeReason>? onOpenChange,
  VoidCallback? onPagePressed,
}) {
  return SizedBox(
    width: _size.width,
    height: _size.height,
    child: Overlay(
      initialEntries: [
        OverlayEntry(
          builder: (context) => Align(
            alignment: Alignment.topLeft,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  GlazeButton(label: 'Page button', onPressed: onPagePressed ?? () {}),
                  GlazeDrawer(
                    open: open,
                    side: side,
                    modal: modal,
                    closeOnOutsidePress: closeOnOutsidePress,
                    dismissible: dismissible,
                    showClose: showClose,
                    showHandle: showHandle,
                    onOpenChange: open == null ? onOpenChange : writes(open, onOpenChange),
                    title: 'Studio Display',
                    description: 'Connected over USB-C.',
                    trigger: (context, t) => GlazeButton(
                      label: 'Details',
                      variant: GlazeButtonVariant.tertiary,
                      focusNode: t.focusNode,
                      autofocus: true,
                      onPressed: t.toggle,
                    ),
                    content: (context) => Column(
                      mainAxisSize: side == GlazeDrawerSide.bottom || side == GlazeDrawerSide.top
                          ? MainAxisSize.min
                          : MainAxisSize.max,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 8,
                      children: [
                        const Text('Serial  C02XK1LMQ6'),
                        const Text('Firmware  17.4.1'),
                        if (side == GlazeDrawerSide.right || side == GlazeDrawerSide.left) const Spacer(),
                        GlazeButton(label: 'Restart', variant: GlazeButtonVariant.primary, onPressed: () {}),
                        const GlazeDrawerClose(label: 'Done'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    ),
  );
}

Future<void> _openIt(WidgetTester tester) async {
  await tester.tap(find.text('Details'));
  await tester.pumpAndSettle();
}

String? _focusedLabel() =>
    FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<GlazeButton>()?.label;

final _title = find.text('Studio Display');

/// The sheet's box (its clip), in global coordinates.
Rect _sheet(WidgetTester tester) => tester.getRect(find.ancestor(of: _title, matching: find.byType(ClipRRect)).first);

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;
      testWidgets('right $m', (tester) async {
        await pumpGlaze(
          tester,
          _drawer(open: signal(true), showClose: true),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'drawer/right-$m');
      });
      testWidgets('bottom with handle $m', (tester) async {
        await pumpGlaze(
          tester,
          _drawer(open: signal(true), side: GlazeDrawerSide.bottom),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'drawer/bottom-$m');
      });
    }
  });

  group('behavior', () {
    testWidgets('the trigger opens it; focus goes to the first control', (tester) async {
      await pumpGlaze(tester, _drawer(), size: _size);
      expect(_title, findsNothing);
      await _openIt(tester);
      expect(_title, findsOneWidget);
      expect(_focusedLabel(), 'Restart');
    });

    testWidgets('showClose: the close button takes focus first and closes', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open, showClose: true), size: _size);
      await _openIt(tester);
      expect(FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<GlazeButton>()?.label, isNull);
      expect(find.bySemanticsLabel('Close'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Close'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(_title, findsNothing);
    });

    testWidgets('Tab is trapped', (tester) async {
      await pumpGlaze(tester, _drawer(open: signal(true)), size: _size);
      await tester.pumpAndSettle();
      final seen = <String?>[];
      for (var i = 0; i < 6; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        seen.add(_focusedLabel());
      }
      expect(seen.toSet(), {'Restart', 'Done'});
    });

    testWidgets('Escape closes and focus returns to the trigger', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await _openIt(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(_title, findsNothing);
      expect(_focusedLabel(), 'Details');
    });

    // The exit is the slow tier's tween (160ms) from the first frame after
    // the close: one frame to start it, then 160ms.
    testWidgets('the exit takes the slow tier tween: gone 200ms after its first frame', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await _openIt(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pump();
      expect(_title, findsOneWidget);
      await tester.pump(const Duration(milliseconds: 200));
      await tester.pump();
      expect(_title, findsNothing);
    });

    testWidgets('an outside press closes it and the page takes no input', (tester) async {
      final open = signal(true);
      var page = 0;
      await pumpGlaze(
        tester,
        _drawer(open: open, onPagePressed: () => page++),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Page button'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(page, 0);
      expect(open.value, isFalse);
      expect(_title, findsNothing);
    });

    testWidgets('closeOnOutsidePress: false keeps it open', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open, closeOnOutsidePress: false), size: _size);
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(40, 600));
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(_title, findsOneWidget);
    });

    testWidgets('a press inside does not close it', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Firmware  17.4.1'));
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
    });

    testWidgets('the close part closes it', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await _openIt(tester);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(_title, findsNothing);
    });

    // onOpenChange is UI SDK's change callback (before the write, with the
    // reason; can cancel): the caller's own write to `open` is not reported.
    testWidgets('open is two-way; internal when null; onOpenChange fires for user changes', (tester) async {
      final log = <(bool, SheetChangeReason)>[];
      final open = signal(false);
      await pumpGlaze(
        tester,
        _drawer(open: open, onOpenChange: (next, d) => log.add((next, d.reason))),
        size: _size,
      );
      open.value = true;
      await tester.pumpAndSettle();
      expect(_title, findsOneWidget);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(log, [(false, SheetChangeReason.closePress)]);

      await pumpGlaze(tester, _drawer(), size: _size);
      await _openIt(tester);
      expect(_title, findsOneWidget);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(_title, findsNothing);
    });

    testWidgets('the trigger asks through the funnel: a canceled open stays closed; a press closes', (tester) async {
      final log = <(bool, SheetChangeReason)>[];
      var refuse = true;
      final open = signal(false);
      await pumpGlaze(
        tester,
        _drawer(
          open: open,
          onOpenChange: (next, d) {
            log.add((next, d.reason));
            if (refuse) d.cancel();
          },
        ),
        size: _size,
      );
      await _openIt(tester);
      expect(open.value, isFalse);
      expect(log, [(true, SheetChangeReason.triggerPress)]);
      expect(_title, findsNothing, reason: 'the canceled open shows nothing');
      refuse = false;
      await _openIt(tester);
      expect(open.value, isTrue);
      expect(_title, findsOneWidget);
      expect(log.last, (true, SheetChangeReason.triggerPress));
    });

    testWidgets('non-modal: the page stays live and no scrim blocks it', (tester) async {
      var page = 0;
      final open = signal(true);
      await pumpGlaze(
        tester,
        _drawer(open: open, modal: false, onPagePressed: () => page++),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Page button'));
      await tester.pumpAndSettle();
      expect(page, 1);
    });
  });

  group('sides', () {
    testWidgets('each side pins the sheet to its edge', (tester) async {
      final window = Rect.fromLTWH(0, 0, _size.width * 2, _size.height * 2);
      for (final (side, check) in <(GlazeDrawerSide, bool Function(Rect))>[
        (GlazeDrawerSide.right, (r) => r.right == window.right && r.height == window.height && r.width == 800),
        (GlazeDrawerSide.left, (r) => r.left == 0 && r.height == window.height && r.width == 800),
        (GlazeDrawerSide.bottom, (r) => r.bottom == window.bottom && r.width == window.width),
        (GlazeDrawerSide.top, (r) => r.top == 0 && r.width == window.width),
        (GlazeDrawerSide.end, (r) => r.right == window.right),
        (GlazeDrawerSide.start, (r) => r.left == 0),
      ]) {
        await tester.pumpWidget(const SizedBox());
        await pumpGlaze(
          tester,
          _drawer(open: signal(true), side: side),
          size: _size,
        );
        await tester.pumpAndSettle();
        expect(check(_sheet(tester)), isTrue, reason: '$side ${_sheet(tester)}');
      }
    });

    testWidgets('start and end follow the text direction', (tester) async {
      final open = signal(true);
      await tester.pumpWidget(
        Directionality(
          textDirection: TextDirection.rtl,
          child: GlazeTheme(
            data: GlazeThemeData(mode: GlazeMode.light),
            child: Overlay(
              initialEntries: [
                OverlayEntry(
                  builder: (context) => GlazeDrawer(
                    open: open,
                    side: GlazeDrawerSide.start,
                    title: 'Studio Display',
                    trigger: (context, t) => const SizedBox(),
                    content: (context) => const SizedBox(),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final view = tester.view.physicalSize / tester.view.devicePixelRatio;
      expect(_sheet(tester).right, view.width);
    });

    testWidgets('the handle is on bottom and top sheets only', (tester) async {
      final handle = find.byWidgetPredicate((w) => w is MouseRegion && w.cursor == SystemMouseCursors.grab);
      await tester.pumpWidget(const SizedBox());
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: GlazeDrawerSide.bottom),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(handle, findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: GlazeDrawerSide.top),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(handle, findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: GlazeDrawerSide.right),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(handle, findsNothing);
      await tester.pumpWidget(const SizedBox());
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: GlazeDrawerSide.bottom, showHandle: false),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(handle, findsNothing);
    });
  });

  group('drag', () {
    Future<Offset> start(
      WidgetTester tester, {
      GlazeDrawerSide side = GlazeDrawerSide.right,
      bool dismissible = true,
    }) async {
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: side, dismissible: dismissible),
        size: _size,
      );
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      // A spot in the sheet's padding, away from any control.
      return switch (side) {
        GlazeDrawerSide.right => Offset(r.left + 20, r.center.dy),
        GlazeDrawerSide.left => Offset(r.right - 20, r.center.dy),
        GlazeDrawerSide.top => Offset(r.center.dx, r.bottom - 20),
        _ => Offset(r.center.dx, r.top + 14),
      };
    }

    testWidgets('the sheet follows the pointer toward its edge', (tester) async {
      final from = await start(tester);
      final rest = _sheet(tester).left;
      final g = await tester.startGesture(from, kind: PointerDeviceKind.mouse);
      await g.moveBy(const Offset(40, 0));
      await tester.pump();
      await g.moveBy(const Offset(100, 0));
      await tester.pump();
      expect(_sheet(tester).left - rest, closeTo(140, 1));
      // Dragging away from the edge pulls it in only by the rubber band
      // (UI SDK's iOS band: at most 24 logical px, 48 here at 2x).
      await g.moveBy(const Offset(-400, 0));
      await tester.pump();
      expect(rest - _sheet(tester).left, inExclusiveRange(30, 48));
      await g.up();
      await tester.pumpAndSettle();
    });

    testWidgets('a drag past the threshold closes a right sheet dragged right', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      await tester.timedDragFrom(
        Offset(r.left + 20, r.center.dy),
        Offset(r.width * 0.6, 0),
        const Duration(seconds: 1),
      );
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(_title, findsNothing);
    });

    testWidgets('a short drag springs back', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      await tester.timedDragFrom(
        Offset(r.left + 20, r.center.dy),
        Offset(r.width * 0.2, 0),
        const Duration(seconds: 1),
      );
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(_sheet(tester), r);
    });

    testWidgets('a fast fling closes it even a short way', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      await tester.timedDragFrom(
        Offset(r.left + 20, r.center.dy),
        Offset(r.width * 0.15, 0),
        const Duration(milliseconds: 60),
      );
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('a fast fling away from the edge springs back', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      final g = await tester.startGesture(Offset(r.left + 20, r.center.dy));
      await g.moveBy(const Offset(200, 0));
      await tester.pump(const Duration(milliseconds: 200));
      await g.moveBy(const Offset(-120, 0));
      await tester.pump(const Duration(milliseconds: 20));
      await g.moveBy(const Offset(-60, 0));
      await tester.pump(const Duration(milliseconds: 20));
      await g.up();
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(_sheet(tester), r);
    });

    testWidgets('a bottom sheet closes by dragging down, a top sheet by dragging up, a left sheet by dragging left', (
      tester,
    ) async {
      for (final (side, dir) in [
        (GlazeDrawerSide.bottom, const Offset(0, 1)),
        (GlazeDrawerSide.top, const Offset(0, -1)),
        (GlazeDrawerSide.left, const Offset(-1, 0)),
      ]) {
        final open = signal(true);
        await tester.pumpWidget(const SizedBox());
        await pumpGlaze(
          tester,
          _drawer(open: open, side: side),
          size: _size,
        );
        await tester.pumpAndSettle();
        final r = _sheet(tester);
        final from = switch (side) {
          GlazeDrawerSide.top => Offset(r.center.dx, r.bottom - 14),
          GlazeDrawerSide.left => Offset(r.right - 20, r.center.dy),
          _ => Offset(r.center.dx, r.top + 14),
        };
        final extent = dir.dx != 0 ? r.width : r.height;
        // The wrong way first: nothing happens.
        await tester.timedDragFrom(from, -dir * (extent * 0.6), const Duration(seconds: 1));
        await tester.pumpAndSettle();
        expect(open.value, isTrue, reason: '$side the wrong way');
        await tester.timedDragFrom(from, dir * (extent * 0.6), const Duration(seconds: 1));
        await tester.pumpAndSettle();
        expect(open.value, isFalse, reason: '$side');
      }
    });

    testWidgets('dismissible: false blocks drag and Escape; close parts still work', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _drawer(open: open, dismissible: false), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      await tester.timedDragFrom(
        Offset(r.left + 20, r.center.dy),
        Offset(r.width * 0.9, 0),
        const Duration(milliseconds: 100),
      );
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(_sheet(tester), r);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });
  });

  group('motion', () {
    testWidgets('the sheet travels in from its edge', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      open.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      final mid = _sheet(tester);
      await tester.pumpAndSettle();
      final end = _sheet(tester);
      expect(mid.left, greaterThan(end.left));
      open.value = false;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      expect(_sheet(tester).left, greaterThan(end.left));
      await tester.pumpAndSettle();
      expect(_title, findsNothing);
    });

    testWidgets('reduced motion keeps the fade and drops the travel', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size, reducedMotion: true);
      open.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      // The fade is a composited opacity (rill's ReactiveOpacity), not a widget.
      double opacity() => tester
          .renderObject<RenderReactiveOpacity>(find.ancestor(of: _title, matching: find.byType(ReactiveOpacity)).first)
          .opacity;
      final mid = _sheet(tester);
      expect(opacity(), inExclusiveRange(0, 1));
      await tester.pumpAndSettle();
      expect(opacity(), 1);
      expect(_sheet(tester), mid);
      open.value = false;
      await tester.pumpAndSettle();
      expect(_title, findsNothing);
    });
  });

  group('lifecycle', () {
    testWidgets('disposed mid-enter and mid-exit: no exception', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _drawer(open: open), size: _size);
      open.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 1));
      expect(tester.takeException(), isNull);

      final again = signal(true);
      await pumpGlaze(tester, _drawer(open: again), size: _size);
      await tester.pumpAndSettle();
      again.value = false;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 1));
      expect(tester.takeException(), isNull);
    });

    testWidgets('disposed mid-drag: no exception', (tester) async {
      await pumpGlaze(tester, _drawer(open: signal(true)), size: _size);
      await tester.pumpAndSettle();
      final r = _sheet(tester);
      final g = await tester.startGesture(Offset(r.left + 20, r.center.dy));
      await g.moveBy(const Offset(60, 0));
      await tester.pump();
      await g.moveBy(const Offset(60, 0));
      await tester.pumpWidget(const SizedBox());
      await g.up();
      await tester.pump(const Duration(seconds: 1));
      expect(tester.takeException(), isNull);
    });
  });

  group('showGlazeDrawer', () {
    Future<List<bool>> show(WidgetTester tester) async {
      late BuildContext ctx;
      await pumpGlaze(
        tester,
        Builder(
          builder: (context) {
            ctx = context;
            return GlazeButton(label: 'Open', onPressed: () {}, autofocus: true);
          },
        ),
        size: _size,
      );
      final result = showGlazeDrawer(
        ctx,
        title: 'Studio Display',
        side: GlazeDrawerSide.right,
        content: (context) => const GlazeDrawerClose(label: 'Done'),
      );
      await tester.pumpAndSettle();
      final done = [false];
      unawaited(result.then((_) => done[0] = true));
      return done;
    }

    testWidgets('completes when the close part closes it', (tester) async {
      final done = await show(tester);
      expect(_title, findsOneWidget);
      await tester.tap(find.text('Done'));
      await tester.pumpAndSettle();
      expect(done[0], isTrue);
      expect(_title, findsNothing);
    });

    testWidgets('Escape closes it; focus returns', (tester) async {
      final done = await show(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(done[0], isTrue);
      expect(_focusedLabel(), 'Open');
    });
  });

  group('semantics', () {
    testWidgets('a dialog named by the title, scopes the route', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _drawer(open: signal(true)), size: _size);
      await tester.pumpAndSettle();
      final node = tester.getSemantics(
        find.byWidgetPredicate((w) => w is Semantics && w.properties.role == SemanticsRole.dialog),
      );
      final data = node.getSemanticsData();
      expect(data.role, SemanticsRole.dialog);
      expect(data.flagsCollection.scopesRoute, isTrue);
      expect(data.flagsCollection.namesRoute, isTrue);
      expect(node.label, 'Studio Display');
      handle.dispose();
    });

    testWidgets('the handle is a button', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _drawer(open: signal(true), side: GlazeDrawerSide.bottom),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(
        tester.getSemantics(find.bySemanticsLabel('Drag handle')),
        matchesSemantics(label: 'Drag handle', isButton: true),
      );
      handle.dispose();
    });
  });
}
