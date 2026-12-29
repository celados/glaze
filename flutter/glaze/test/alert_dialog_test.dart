import 'dart:async';

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(480, 300);

Widget _dialog({
  Signal<bool>? open,
  Readable<bool>? busy,
  bool destructive = false,
  VoidCallback? onConfirm,
  GlazeChangeCallback<bool, AlertDialogOpenReason>? onOpenChange,
  WidgetBuilder? content,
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
                  GlazeButton(label: 'Page button', onPressed: () {}),
                  GlazeAlertDialog(
                    open: open,
                    busy: busy,
                    destructive: destructive,
                    onConfirm: onConfirm,
                    onOpenChange: open == null ? onOpenChange : writes(open, onOpenChange),
                    content: content,
                    title: 'Revert this change?',
                    description: 'The config goes back to the previous version. Unsaved edits are lost.',
                    confirmLabel: 'Revert',
                    trigger: (context, t) => GlazeButton(
                      label: 'Revert…',
                      variant: GlazeButtonVariant.tertiary,
                      focusNode: t.focusNode,
                      autofocus: true,
                      onPressed: t.toggle,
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
  await tester.tap(find.text('Revert…'));
  await tester.pumpAndSettle();
}

String? _focusedLabel() =>
    FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<GlazeButton>()?.label;

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;
      testWidgets('neutral $m', (tester) async {
        await pumpGlaze(
          tester,
          _dialog(open: signal(true)),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'alert_dialog/neutral-$m');
      });
      testWidgets('destructive $m', (tester) async {
        await pumpGlaze(
          tester,
          _dialog(open: signal(true), destructive: true),
          mode: mode,
          size: _size,
        );
        await tester.pumpAndSettle();
        await expectGolden(tester, 'alert_dialog/destructive-$m');
      });
      testWidgets('busy $m', (tester) async {
        await pumpGlaze(
          tester,
          _dialog(open: signal(true), destructive: true, busy: signal(true)),
          mode: mode,
          size: _size,
          reducedMotion: true, // the spinner at rest: no wall-clock phase
        );
        await tester.pump(const Duration(milliseconds: 500));
        await expectGolden(tester, 'alert_dialog/busy-$m');
      });
    }
  });

  group('behavior', () {
    testWidgets('click opens; focus starts on Cancel', (tester) async {
      await pumpGlaze(tester, _dialog(), size: _size);
      expect(find.text('Revert this change?'), findsNothing);
      await _openIt(tester);
      expect(find.text('Revert this change?'), findsOneWidget);
      expect(_focusedLabel(), 'Cancel');
    });

    testWidgets('Tab is trapped', (tester) async {
      await pumpGlaze(tester, _dialog(open: signal(true)), size: _size);
      await tester.pumpAndSettle();
      final seen = <String?>[];
      for (var i = 0; i < 5; i++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        seen.add(_focusedLabel());
      }
      expect(seen.toSet(), {'Cancel', 'Revert'});
    });

    testWidgets('Escape cancels and focus returns to the trigger', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _dialog(open: open), size: _size);
      await _openIt(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(find.text('Revert this change?'), findsNothing);
      expect(_focusedLabel(), 'Revert…');
    });

    testWidgets('an outside press does not close it and the page takes no input', (tester) async {
      final open = signal(true);
      await pumpGlaze(tester, _dialog(open: open), size: _size);
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(460, 280));
      await tester.tap(find.text('Page button'), warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(find.text('Revert this change?'), findsOneWidget);
    });

    testWidgets('Cancel closes; confirm calls onConfirm and closes', (tester) async {
      var confirmed = 0;
      final open = signal(false);
      await pumpGlaze(
        tester,
        _dialog(open: open, onConfirm: () => confirmed++),
        size: _size,
      );
      await _openIt(tester);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(confirmed, 0);
      await _openIt(tester);
      await tester.tap(find.text('Revert'));
      await tester.pumpAndSettle();
      expect(confirmed, 1);
      expect(open.value, isFalse);
    });

    testWidgets('a confirm that starts work keeps it open until the owner closes it', (tester) async {
      final open = signal(false);
      final busy = signal(false);
      await pumpGlaze(
        tester,
        _dialog(open: open, busy: busy, onConfirm: () => busy.value = true),
        size: _size,
      );
      await _openIt(tester);
      await tester.tap(find.text('Revert'));
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      busy.value = false;
      open.value = false;
      await tester.pumpAndSettle();
      expect(find.text('Revert this change?'), findsNothing);
    });

    testWidgets('busy blocks Cancel and Escape', (tester) async {
      final open = signal(true);
      final busy = signal(true);
      await pumpGlaze(
        tester,
        _dialog(open: open, busy: busy),
        size: _size,
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Cancel'), warnIfMissed: false);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      busy.value = false;
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
    });

    testWidgets('open is two-way: writes from the app are followed without onOpenChange', (tester) async {
      final log = <(bool, AlertDialogOpenReason)>[];
      final open = signal(false);
      await pumpGlaze(
        tester,
        _dialog(open: open, onOpenChange: (next, d) => log.add((next, d.reason))),
        size: _size,
      );
      open.value = true;
      await tester.pumpAndSettle();
      expect(find.text('Revert this change?'), findsOneWidget);
      expect(log, isEmpty);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(open.value, isFalse);
      expect(log, [(false, AlertDialogOpenReason.closePress)]);

      await pumpGlaze(tester, _dialog(), size: _size);
      await _openIt(tester);
      expect(find.text('Revert this change?'), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(find.text('Revert this change?'), findsNothing);
    });

    testWidgets('each answer asks with its reason; a cancel keeps the dialog', (tester) async {
      final log = <AlertDialogOpenReason>[];
      var refuse = false;
      final open = signal(false);
      await pumpGlaze(
        tester,
        _dialog(
          open: open,
          onOpenChange: (next, d) {
            log.add(d.reason);
            if (refuse) d.cancel();
          },
        ),
        size: _size,
      );
      await _openIt(tester);
      await tester.tap(find.text('Revert'));
      await tester.pumpAndSettle();
      await _openIt(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(log, [
        AlertDialogOpenReason.triggerPress,
        AlertDialogOpenReason.action,
        AlertDialogOpenReason.triggerPress,
        AlertDialogOpenReason.escapeKey,
      ]);
      await _openIt(tester);
      refuse = true;
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(open.value, isTrue);
      expect(find.text('Revert this change?'), findsOneWidget);
    });

    testWidgets('system back answers no; the route stays', (tester) async {
      final log = <(AlertDialogOpenReason, ChangeSource)>[];
      final open = signal(false);
      final navigator = GlobalKey<NavigatorState>();
      await pumpGlaze(
        tester,
        WidgetsApp(
          navigatorKey: navigator,
          color: const Color(0xFF000000),
          pageRouteBuilder: <T>(settings, builder) =>
              PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
          home: const SizedBox.expand(),
        ),
        size: _size,
      );
      unawaited(
        navigator.currentState!.push(
          PageRouteBuilder<void>(
            pageBuilder: (_, _, _) => _dialog(open: open, onOpenChange: (_, d) => log.add((d.reason, d.source))),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await _openIt(tester);
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(log.last, (AlertDialogOpenReason.back, ChangeSource.system));
      expect(open.value, isFalse);
      expect(navigator.currentState!.canPop(), isTrue, reason: 'the host route stays');
    });

    testWidgets('content sits in the body', (tester) async {
      await pumpGlaze(
        tester,
        _dialog(open: signal(true), content: (context) => const Text('3 files changed')),
        size: _size,
      );
      await tester.pumpAndSettle();
      expect(find.text('3 files changed'), findsOneWidget);
    });

    testWidgets('reduced motion keeps the fade and drops the scale', (tester) async {
      final open = signal(false);
      await pumpGlaze(tester, _dialog(open: open), size: _size, reducedMotion: true);
      open.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      // Presence moves the composite layer: read the render objects.
      double opacity() => tester
          .renderObject<RenderReactiveOpacity>(
            find.ancestor(of: find.text('Revert this change?'), matching: find.byType(ReactiveOpacity)).first,
          )
          .opacity;
      RenderReactiveTransform scale() => tester.renderObject<RenderReactiveTransform>(
        find.ancestor(of: find.text('Revert this change?'), matching: find.byType(ReactiveTransform)).first,
      );
      expect(opacity(), inExclusiveRange(0, 1));
      expect(scale().matrix.getMaxScaleOnAxis(), 1);
      await tester.pumpAndSettle();
      expect(opacity(), 1);
      open.value = false;
      await tester.pumpAndSettle();
      expect(find.text('Revert this change?'), findsNothing);
    });
  });

  group('showGlazeAlertDialog', () {
    Future<(Future<bool>, BuildContext)> start(WidgetTester tester) async {
      late BuildContext ctx;
      await pumpGlaze(
        tester,
        Builder(
          builder: (context) {
            ctx = context;
            return GlazeButton(label: 'Ask', onPressed: () {}, autofocus: true);
          },
        ),
        size: _size,
      );
      final result = showGlazeAlertDialog(
        ctx,
        title: 'Discard draft?',
        description: 'This cannot be undone.',
        confirmLabel: 'Discard',
        destructive: true,
      );
      await tester.pumpAndSettle();
      return (result, ctx);
    }

    testWidgets('resolves true on confirm', (tester) async {
      final (result, _) = await start(tester);
      expect(find.text('Discard draft?'), findsOneWidget);
      expect(_focusedLabel(), 'Cancel');
      bool? value;
      unawaited(result.then((v) => value = v));
      await tester.tap(find.text('Discard'));
      await tester.pumpAndSettle();
      expect(value, isTrue);
      expect(find.text('Discard draft?'), findsNothing);
    });

    testWidgets('resolves false on Cancel', (tester) async {
      final (result, _) = await start(tester);
      bool? value;
      unawaited(result.then((v) => value = v));
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(value, isFalse);
      expect(find.text('Discard draft?'), findsNothing);
    });

    testWidgets('resolves false on Escape; focus returns', (tester) async {
      final (result, _) = await start(tester);
      bool? value;
      unawaited(result.then((v) => value = v));
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(value, isFalse);
      expect(_focusedLabel(), 'Ask');
    });
  });

  group('semantics', () {
    testWidgets('alert dialog named by the title, scopes the route', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _dialog(open: signal(true)), size: _size);
      await tester.pumpAndSettle();
      final node = tester.getSemantics(
        find.byWidgetPredicate((w) => w is Semantics && w.properties.role == SemanticsRole.alertDialog),
      );
      final data = node.getSemanticsData();
      expect(data.role, SemanticsRole.alertDialog);
      expect(data.flagsCollection.scopesRoute, isTrue);
      expect(data.flagsCollection.namesRoute, isTrue);
      expect(node.label, 'Revert this change?');
      expect(find.text('The config goes back to the previous version. Unsaved edits are lost.'), findsOneWidget);
      handle.dispose();
    });
  });
}
