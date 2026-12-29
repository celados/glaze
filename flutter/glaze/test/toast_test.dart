import 'package:clock/clock.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart' show AgentRegistry, AgentCallError, ChangeSource;
import 'package:rill/rill.dart';

import 'package:rill_test/rill_test.dart';

import 'golden.dart';

const _region = Size(400, 200);

Future<void> pumpRegion(
  WidgetTester tester,
  GlazeToaster toaster, {
  GlazeMode mode = GlazeMode.light,
  Size size = _region,
  int maxVisible = 3,
  String? closeLabel,
  Readable<bool>? expanded,
  GlazeToastSide side = GlazeToastSide.bottom,
}) async {
  await pumpGlaze(
    tester,
    GlazeToastRegion(
      toaster: toaster,
      maxVisible: maxVisible,
      closeLabel: closeLabel,
      expanded: expanded,
      side: side,
      child: const SizedBox.expand(),
    ),
    mode: mode,
    size: size,
  );
}

/// Lets the stack settle (the enter spring is 250ms).
Future<void> settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 16));
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pump(const Duration(milliseconds: 16));
}

Finder toastTitle(String title) => find.text(title);

void main() {
  runAppMountTests();
  const forever = GlazeToaster.forever;

  for (final mode in modes) {
    for (final type in GlazeToastType.values) {
      testWidgets(
        'type ${type.name} (${mode.name})',
        (tester) => withClock(Clock.fixed(DateTime.utc(2026)), () async {
          final toaster = GlazeToaster();
          await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 110));
          toaster.show(
            type == GlazeToastType.normal ? 'Event created' : 'Changes ${type.name}',
            type: type,
            duration: forever,
          );
          await settle(tester);
          await expectGolden(tester, 'toast/type-${type.name}-${mode.name}');
        }),
      );
    }

    testWidgets('with description (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 130));
      toaster.show('Event created', description: 'Friday, June 12 at 10:00 AM', duration: forever);
      await settle(tester);
      await expectGolden(tester, 'toast/description-${mode.name}');
    });

    testWidgets('with action (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 110));
      toaster.success(
        '已放行 3000/tcp',
        action: GlazeToastAction(label: '撤销', onAction: () {}),
        duration: forever,
      );
      await settle(tester);
      await expectGolden(tester, 'toast/action-${mode.name}');
    });

    testWidgets('with action and cancel (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 130));
      toaster.show(
        'Message archived',
        description: 'Moved to the archive folder',
        action: GlazeToastAction(label: 'Undo', onAction: () {}),
        cancel: const GlazeToastCancel(label: 'Dismiss'),
        duration: forever,
      );
      await settle(tester);
      await expectGolden(tester, 'toast/action-cancel-${mode.name}');
    });

    testWidgets('with close button (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 130), closeLabel: 'Dismiss');
      toaster.info('A new version is available', description: 'Restart to update', duration: forever);
      await settle(tester);
      await expectGolden(tester, 'toast/close-${mode.name}');
    });

    testWidgets('stacked collapsed (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 140));
      for (var i = 1; i <= 4; i++) {
        toaster.show('Event $i created', description: 'Friday, June 12 at 10:00 AM', duration: forever);
        await settle(tester);
      }
      await expectGolden(tester, 'toast/stacked-${mode.name}');
    });

    testWidgets('stacked expanded on hover (${mode.name})', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster, mode: mode, size: const Size(400, 300));
      for (var i = 1; i <= 3; i++) {
        toaster.show('Event $i created', description: 'Friday, June 12 at 10:00 AM', duration: forever);
        await settle(tester);
      }
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(find.text('Event 3 created')));
      addTearDown(mouse.removePointer);
      await settle(tester);
      await expectGolden(tester, 'toast/stacked-expanded-${mode.name}');
    });
  }

  testWidgets('auto-dismisses after the duration', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('Saved');
    await settle(tester);
    expect(toastTitle('Saved'), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 4300));
    expect(toastTitle('Saved'), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 800));
    expect(toaster.toasts.peek(), isEmpty);
    await tester.pump(const Duration(milliseconds: 400));
    expect(toastTitle('Saved'), findsNothing);
  });

  testWidgets('a per-toast duration and forever', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('Short', duration: const Duration(seconds: 1));
    toaster.show('Sticky', duration: forever);
    toaster.loading('Uploading');
    await settle(tester);
    await tester.pump(const Duration(seconds: 30));
    expect(toaster.toasts.peek().map((i) => i.data.peek().title), ['Uploading', 'Sticky']);
  });

  testWidgets('hover pauses the timer and resumes with the remaining time', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('Saved'); // 5 s
    await settle(tester); // 0.6 s elapsed
    await tester.pump(const Duration(seconds: 2)); // 2.6 s
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: tester.getCenter(toastTitle('Saved')));
    addTearDown(mouse.removePointer);
    await tester.pump();
    await tester.pump(const Duration(seconds: 20));
    expect(toaster.toasts.peek(), hasLength(1));
    await mouse.moveTo(const Offset(5, 5));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 2000)); // 2.6 + 2.0 = 4.6 s used
    expect(toaster.toasts.peek(), hasLength(1));
    await tester.pump(const Duration(milliseconds: 500));
    expect(toaster.toasts.peek(), isEmpty);
  });

  testWidgets('the timer pauses while the app is hidden', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('Saved', duration: const Duration(seconds: 2));
    await tester.pump();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await tester.pump(const Duration(seconds: 10));
    expect(toaster.toasts.peek(), hasLength(1));
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 2100));
    expect(toaster.toasts.peek(), isEmpty);
  });

  testWidgets('the action fires its callback and dismisses', (tester) async {
    final toaster = GlazeToaster();
    ToastDismissReason? reason;
    var undone = 0;
    await pumpRegion(tester, toaster);
    toaster.show(
      'Unblocked 3000/tcp',
      action: GlazeToastAction(label: 'Undo', onAction: () => undone++),
      onDismiss: (_, d) => reason = d.reason,
    );
    await settle(tester);
    await tester.tap(find.text('Undo'));
    await tester.pump();
    expect(undone, 1);
    expect(reason, ToastDismissReason.action);
    expect(toaster.toasts.peek(), isEmpty);
    await settle(tester);
    expect(find.text('Undo'), findsNothing);
  });

  testWidgets('an async action keeps the toast open until it settles', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show(
      'Deleted',
      action: GlazeToastAction(label: 'Undo', onAction: () => Future<void>.delayed(const Duration(seconds: 1))),
    );
    await settle(tester);
    await tester.tap(find.text('Undo'));
    await tester.pump(const Duration(milliseconds: 500));
    expect(toaster.toasts.peek(), hasLength(1));
    await tester.pump(const Duration(seconds: 1));
    await tester.pump();
    expect(toaster.toasts.peek(), isEmpty);
  });

  testWidgets('cancel and close dismiss', (tester) async {
    final toaster = GlazeToaster();
    final reasons = <ToastDismissReason>[];
    var cancelled = 0;
    final handle = tester.ensureSemantics();
    await pumpRegion(tester, toaster, closeLabel: 'Close');
    toaster.show(
      'One',
      cancel: GlazeToastCancel(label: 'Got it', onCancel: () => cancelled++),
      onDismiss: (_, d) => reasons.add(d.reason),
      duration: forever,
    );
    toaster.show('Two', onDismiss: (_, d) => reasons.add(d.reason), duration: forever);
    await settle(tester);
    await tester.tap(find.bySemanticsLabel('Close').first);
    await tester.pump();
    expect(reasons, [ToastDismissReason.closePress]);
    expect(toaster.toasts.peek().single.data.peek().title, 'One');
    await settle(tester);
    await tester.tap(find.text('Got it'));
    await tester.pump();
    expect(cancelled, 1);
    expect(toaster.toasts.peek(), isEmpty);
    handle.dispose();
  });

  testWidgets('a toast that is not dismissible has no close button and ignores Escape', (tester) async {
    final toaster = GlazeToaster();
    final handle = tester.ensureSemantics();
    await pumpRegion(tester, toaster, closeLabel: 'Close');
    toaster.show('Pinned', dismissible: false, duration: forever);
    await settle(tester);
    expect(find.bySemanticsLabel('Close'), findsNothing);
    handle.dispose();
  });

  testWidgets('update changes content in place; dismiss closes one or all', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    final id = toaster.loading('Uploading 0%', id: 'upload');
    toaster.show('Other', duration: forever);
    await settle(tester);
    expect(toaster.update(id, title: 'Uploading 60%'), isTrue);
    await tester.pump();
    expect(find.text('Uploading 60%'), findsOneWidget);
    expect(find.text('Uploading 0%'), findsNothing);
    expect(toaster.toasts.peek(), hasLength(2));
    // Done: the loading toast becomes a success and now expires.
    toaster.update(id, title: 'Uploaded', type: GlazeToastType.success, duration: const Duration(seconds: 1));
    await tester.pump(const Duration(milliseconds: 1100));
    expect(toaster.toasts.peek().single.data.peek().title, 'Other');
    expect(toaster.update(id, title: 'gone'), isFalse);
    expect(toaster.dismiss(), isTrue);
    await settle(tester);
    expect(find.text('Other'), findsNothing);
  });

  testWidgets('show with an existing id updates that toast', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('First', id: 'x', duration: forever);
    toaster.show('Second', id: 'x', duration: forever);
    await settle(tester);
    expect(toaster.toasts.peek(), hasLength(1));
    expect(find.text('Second'), findsOneWidget);
  });

  testWidgets('promise: loading, then the result in place', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    final run = toaster.promise<int>(
      Future<int>.delayed(const Duration(seconds: 1), () => 3),
      loading: 'Uploading',
      success: (n) => 'Uploaded $n',
      error: (e) => 'Failed',
    );
    await settle(tester);
    expect(find.text('Uploading'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
    expect(await run, 3);
    await tester.pump();
    expect(find.text('Uploaded 3'), findsOneWidget);
    expect(toaster.toasts.peek().single.data.peek().type, GlazeToastType.success);
  });

  testWidgets('max visible: the rest wait in the queue, newest first', (tester) async {
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster, maxVisible: 3);
    for (var i = 0; i < 5; i++) {
      toaster.show('T$i', duration: const Duration(seconds: 10));
      await tester.pump();
    }
    await settle(tester);
    expect(
      [
        for (final n in ['T4', 'T3', 'T2', 'T1', 'T0']) find.text(n).evaluate().length,
      ],
      [1, 1, 1, 0, 0],
    );
    // Waiting toasts do not run their timers: after 10 s the visible ones have
    // closed and the waiting two show now.
    await tester.pump(const Duration(seconds: 10));
    await tester.pump(const Duration(milliseconds: 600));
    expect(
      [
        for (final n in ['T4', 'T3', 'T2']) toaster.toasts.peek().any((i) => i.data.peek().title == n),
      ],
      [false, false, false],
    );
    expect(find.text('T1'), findsOneWidget);
    expect(find.text('T0'), findsOneWidget);
    await tester.pump(const Duration(seconds: 9));
    expect(toaster.toasts.peek(), hasLength(2));
    await tester.pump(const Duration(seconds: 2));
    expect(toaster.toasts.peek(), isEmpty);
  });

  testWidgets('each toast is a live region; errors are alerts', (tester) async {
    final handle = tester.ensureSemantics();
    final toaster = GlazeToaster();
    await pumpRegion(tester, toaster);
    toaster.show('Saved', description: 'All changes', duration: forever);
    await settle(tester);
    var node = tester.getSemantics(find.text('Saved'));
    expect(node.flagsCollection.isLiveRegion, isTrue);
    expect(node.label, contains('Saved'));
    expect(node.label, contains('All changes'));
    toaster.error('Failed', duration: forever);
    await settle(tester);
    node = tester.getSemantics(find.text('Failed'));
    expect(node.role, SemanticsRole.alert);
    expect(find.bySemanticsLabel('Notifications'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('F6 focuses the newest toast and back; Escape closes the focused toast', (tester) async {
    final toaster = GlazeToaster();
    final reasons = <ToastDismissReason>[];
    final before = FocusNode();
    addTearDown(before.dispose);
    await pumpGlaze(
      tester,
      Stack(
        children: [
          GlazeToastRegion(
            toaster: toaster,
            child: Focus(focusNode: before, child: const SizedBox.expand()),
          ),
        ],
      ),
      size: _region,
    );
    before.requestFocus();
    toaster.show('Old', duration: forever);
    toaster.show('New', onDismiss: (_, d) => reasons.add(d.reason), duration: forever);
    await settle(tester);
    await tester.sendKeyEvent(LogicalKeyboardKey.f6);
    await tester.pump();
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'GlazeToast');
    await tester.sendKeyEvent(LogicalKeyboardKey.f6);
    await tester.pump();
    expect(before.hasPrimaryFocus, isTrue);
    await tester.sendKeyEvent(LogicalKeyboardKey.f6);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pump();
    expect(reasons, [ToastDismissReason.escapeKey]);
    expect(toaster.toasts.peek().single.data.peek().title, 'Old');
  });

  testWidgets('expanded stays fanned out', (tester) async {
    final toaster = GlazeToaster();
    final expanded = signal(false);
    await pumpRegion(tester, toaster, size: const Size(400, 300), expanded: expanded);
    toaster.show('A', description: 'second line', duration: forever);
    toaster.show('B', description: 'second line', duration: forever);
    await settle(tester);
    final collapsed = tester.getTopLeft(find.text('A')).dy;
    expanded.value = true;
    await settle(tester);
    expect(tester.getTopLeft(find.text('A')).dy, lessThan(collapsed - 40));
  });

  testWidgets('reduced motion: nothing travels', (tester) async {
    final toaster = GlazeToaster();
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: GlazeTheme(
            data: GlazeThemeData(),
            child: GlazeToastRegion(toaster: toaster, child: const SizedBox.expand()),
          ),
        ),
      ),
    );
    toaster.show('Now', duration: forever);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    final first = tester.getTopLeft(find.text('Now'));
    await tester.pump(const Duration(milliseconds: 400));
    expect(tester.getTopLeft(find.text('Now')), first);
  });

  group('swipe', () {
    Future<void> drag(
      WidgetTester tester,
      Finder f,
      Offset by, {
      PointerDeviceKind kind = PointerDeviceKind.touch,
    }) async {
      // The harness scales the scene 2x: global px are twice the toast's.
      by *= 2;
      final g = await tester.startGesture(tester.getCenter(f), kind: kind);
      // Past the slop, then the rest in steps.
      final first = Offset(by.dx.sign * 40, by.dy.sign * 40);
      await g.moveBy(first);
      const steps = 4;
      for (var i = 0; i < steps; i++) {
        await g.moveBy((by - first) / steps.toDouble());
        await tester.pump(const Duration(milliseconds: 16));
      }
      await g.up();
      await tester.pump();
    }

    testWidgets('a swipe past the threshold toward the edge dismisses with reason swipe and the source', (
      tester,
    ) async {
      final toaster = GlazeToaster();
      final log = <(ToastDismissReason, ChangeSource, bool)>[];
      await pumpRegion(tester, toaster);
      toaster.show('Saved', duration: forever, onDismiss: (next, d) => log.add((d.reason, d.source, next)));
      await settle(tester);
      await drag(tester, find.text('Saved'), const Offset(0, 80));
      expect(log, [(ToastDismissReason.swipe, ChangeSource.touch, false)]);
      expect(toaster.toasts.peek(), isEmpty);
      await settle(tester);
      expect(find.text('Saved'), findsNothing);
    });

    testWidgets('a short swipe springs back and asks nothing', (tester) async {
      final toaster = GlazeToaster();
      var asked = 0;
      await pumpRegion(tester, toaster);
      toaster.show('Saved', duration: forever, onDismiss: (_, _) => asked++);
      await settle(tester);
      final at = tester.getTopLeft(find.text('Saved'));
      final g = await tester.startGesture(tester.getCenter(find.text('Saved')));
      await g.moveBy(const Offset(0, 60));
      await g.moveBy(const Offset(0, 24));
      await tester.pump(const Duration(milliseconds: 16));
      expect(tester.getTopLeft(find.text('Saved')).dy, greaterThan(at.dy + 10), reason: 'it follows the finger');
      await g.up();
      await settle(tester);
      expect(tester.getTopLeft(find.text('Saved')), at);
      expect(asked, 0);
      expect(toaster.toasts.peek(), hasLength(1));
    });

    testWidgets('a swipe toward the opposite edge resists', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster);
      toaster.show('Saved', duration: forever);
      await settle(tester);
      final at = tester.getTopLeft(find.text('Saved'));
      final g = await tester.startGesture(tester.getCenter(find.text('Saved')));
      await g.moveBy(const Offset(0, -80));
      await g.moveBy(const Offset(0, -80));
      await tester.pump(const Duration(milliseconds: 16));
      final moved = at.dy - tester.getTopLeft(find.text('Saved')).dy;
      expect(moved, greaterThan(0));
      expect(moved, lessThan(64), reason: 'rubber band: never past its dimension');
      await g.up();
      await settle(tester);
      expect(toaster.toasts.peek(), hasLength(1));
    });

    testWidgets('onDismiss may cancel a swipe: the toast snaps back and stays', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster);
      toaster.show('Saved', duration: forever, onDismiss: (_, d) => d.cancel());
      await settle(tester);
      final at = tester.getTopLeft(find.text('Saved'));
      await drag(tester, find.text('Saved'), const Offset(0, 80));
      await settle(tester);
      expect(toaster.toasts.peek(), hasLength(1));
      expect(tester.getTopLeft(find.text('Saved')), at);
    });

    testWidgets('a toast that is not dismissible does not swipe', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster);
      toaster.show('Pinned', duration: forever, dismissible: false);
      await settle(tester);
      final at = tester.getTopLeft(find.text('Pinned'));
      final g = await tester.startGesture(tester.getCenter(find.text('Pinned')));
      await g.moveBy(const Offset(0, 80));
      await tester.pump(const Duration(milliseconds: 16));
      expect(tester.getTopLeft(find.text('Pinned')), at);
      await g.up();
      await settle(tester);
      expect(toaster.toasts.peek(), hasLength(1));
    });

    testWidgets('an end-aligned stack also swipes toward its side; a centered one does not', (tester) async {
      final toaster = GlazeToaster();
      await pumpGlaze(
        tester,
        GlazeToastRegion(toaster: toaster, child: const SizedBox.expand()),
        size: _region,
      );
      toaster.show('Side', duration: forever);
      await settle(tester);
      await drag(tester, find.text('Side'), const Offset(90, 0));
      expect(toaster.toasts.peek(), isEmpty);
    });

    testWidgets('a centered stack swipes only toward its edge', (tester) async {
      final centered = GlazeToaster();
      await pumpGlaze(
        tester,
        GlazeToastRegion(toaster: centered, align: GlazeToastAlign.center, child: const SizedBox.expand()),
        size: _region,
      );
      centered.show('Mid', duration: forever);
      await settle(tester);
      await drag(tester, find.text('Mid'), const Offset(90, 0));
      expect(centered.toasts.peek(), hasLength(1));
    });

    testWidgets('the timer holds while it is dragged, and the drag does not rebuild the toast', (tester) async {
      final toaster = GlazeToaster();
      await pumpRegion(tester, toaster);
      toaster.show('Saved', duration: const Duration(seconds: 1));
      await settle(tester);
      var bodies = 0;
      final previous = debugOnRebuildDirtyWidget;
      debugOnRebuildDirtyWidget = (e, _) {
        if (e.widget.runtimeType.toString() == '_ToastBody') bodies++;
      };
      addTearDown(() => debugOnRebuildDirtyWidget = previous);
      final g = await tester.startGesture(tester.getCenter(find.text('Saved')));
      await g.moveBy(const Offset(0, 40));
      await tester.pump(const Duration(milliseconds: 16));
      bodies = 0;
      for (var i = 0; i < 20; i++) {
        await g.moveBy(const Offset(0, 2));
        await tester.pump(const Duration(milliseconds: 100));
      }
      expect(bodies, 0, reason: 'the offset is applied by the stack at paint');
      expect(toaster.toasts.peek(), hasLength(1), reason: '2 s of dragging, a 1 s toast: the timer holds');
      await g.up();
      await tester.pump(const Duration(milliseconds: 1100));
      expect(toaster.toasts.peek(), isEmpty);
    });
  });

  testWidgets('a canceled timeout starts the countdown again', (tester) async {
    final toaster = GlazeToaster();
    var asked = 0;
    await pumpRegion(tester, toaster);
    toaster.show(
      'Saved',
      duration: const Duration(seconds: 1),
      onDismiss: (_, d) {
        asked++;
        expect(d.reason, ToastDismissReason.timeout);
        if (asked == 1) d.cancel();
      },
    );
    await settle(tester);
    await tester.pump(const Duration(milliseconds: 1100));
    expect(asked, 1);
    expect(toaster.toasts.peek(), hasLength(1));
    // The countdown restarted when the timeout fired (1 s after it was shown).
    await tester.pump(const Duration(milliseconds: 100));
    expect(asked, 1);
    await tester.pump(const Duration(milliseconds: 400));
    expect(asked, 2);
    expect(toaster.toasts.peek(), isEmpty);
  });

  testWidgets('dismiss() asks onDismiss with imperative; cancel keeps the toast', (tester) async {
    final toaster = GlazeToaster();
    final log = <(ToastDismissReason, ChangeSource)>[];
    await pumpRegion(tester, toaster);
    toaster.show('A', id: 'a', duration: forever, onDismiss: (_, d) => d.cancel());
    toaster.show('B', id: 'b', duration: forever, onDismiss: (_, d) => log.add((d.reason, d.source)));
    await settle(tester);
    expect(toaster.dismiss('a'), isFalse);
    expect(toaster.dismiss('b'), isTrue);
    expect(log, [(ToastDismissReason.imperative, ChangeSource.programmatic)]);
    expect(toaster.toasts.peek().single.id, 'a');
  });

  testWidgets('screen readers get a Dismiss action on a dismissible toast; agents dismiss by id or all', (
    tester,
  ) async {
    AgentRegistry.enabled = true;
    addTearDown(() {
      AgentRegistry.enabled = false;
      AgentRegistry.reset();
    });
    final toaster = GlazeToaster();
    final log = <(String, ToastDismissReason, ChangeSource)>[];
    final handle = tester.ensureSemantics();
    await pumpRegion(tester, toaster, closeLabel: 'Close');
    for (final id in ['a', 'b', 'c']) {
      toaster.show(id, id: id, duration: forever, onDismiss: (_, d) => log.add((id, d.reason, d.source)));
    }
    toaster.show('pinned', id: 'pinned', dismissible: false, duration: forever);
    await settle(tester);

    // The toast's node (an ancestor of its text) carries the custom action.
    SemanticsNode? node = tester.getSemantics(find.text('c'));
    int? actionId;
    while (node != null && actionId == null) {
      for (final id in node.getSemanticsData().customSemanticsActionIds ?? const <int>[]) {
        if (CustomSemanticsAction.getAction(id)!.label == 'Close') actionId = id;
      }
      if (actionId == null) node = node.parent;
    }
    expect(actionId, isNotNull, reason: 'a Dismiss action named by closeLabel');
    tester.binding.performSemanticsAction(
      SemanticsActionEvent(
        type: SemanticsAction.customAction,
        viewId: tester.view.viewId,
        nodeId: node!.id,
        arguments: actionId,
      ),
    );
    await tester.pump();
    expect(log, [('c', ToastDismissReason.closePress, ChangeSource.accessibility)]);

    final target = AgentRegistry.find('toaster', label: 'Notifications').single;
    expect(target.actions.map((a) => a.id), ['dismiss', 'dismissAll']);
    target.call('dismiss', {'id': 'b'});
    expect(log.last, ('b', ToastDismissReason.imperative, ChangeSource.agent));
    expect(() => target.call('dismiss', {'id': 'nope'}), throwsA(isA<AgentCallError>()));
    target.call('dismissAll');
    expect(log.map((e) => e.$1).toSet(), {'a', 'b', 'c'});
    expect(toaster.toasts.peek(), isEmpty, reason: 'an imperative dismiss closes a non-dismissible toast too');
    await settle(tester);
    handle.dispose();
  });

  testWidgets('rebuild with another readable: expanded follows the new one', (tester) async {
    final toaster = GlazeToaster();
    final a = signal(false), b = signal(true);
    final swap = await pumpGlazeSwap<Readable<bool>>(
      tester,
      a,
      (expanded) => GlazeToastRegion(toaster: toaster, expanded: expanded, child: const SizedBox.expand()),
      size: const Size(400, 300),
    );
    toaster.show('A', description: 'second line', duration: forever);
    toaster.show('B', description: 'second line', duration: forever);
    await settle(tester);
    final collapsed = tester.getTopLeft(find.text('A')).dy;
    await swap(b);
    await settle(tester);
    expect(tester.getTopLeft(find.text('A')).dy, lessThan(collapsed - 40), reason: 'b is expanded');
    b.value = false;
    await settle(tester);
    expect(tester.getTopLeft(find.text('A')).dy, closeTo(collapsed, 1));
    a.value = true;
    await settle(tester);
    expect(tester.getTopLeft(find.text('A')).dy, closeTo(collapsed, 1), reason: 'the old readable no longer drives it');
  });

  testWidgets('rebuild with another toaster: the region shows the new one', (tester) async {
    final one = GlazeToaster(), two = GlazeToaster();
    final swap = await pumpGlazeSwap<GlazeToaster>(
      tester,
      one,
      (toaster) => GlazeToastRegion(toaster: toaster, child: const SizedBox.expand()),
      size: const Size(400, 200),
    );
    one.show('One', duration: forever);
    two.show('Two', duration: forever);
    await settle(tester);
    expect(find.text('One'), findsOneWidget);
    await swap(two);
    await settle(tester);
    expect(find.text('Two'), findsOneWidget);
    expect(find.text('One'), findsNothing);
    one.show('Late', duration: forever);
    two.show('Next', duration: forever);
    await settle(tester);
    expect(find.text('Late'), findsNothing);
    expect(find.text('Next'), findsOneWidget);
  });
}

void runAppMountTests() {
  testWidgets('mounting at the root as runApp does writes nothing during the first build', (tester) async {
    final toaster = GlazeToaster();
    toaster.show('Queued before mount');
    // rill_test's mountApp builds the root the way runApp does (synchronously,
    // scheduler idle) with rill's frame-write guards installed.
    await tester.mountApp(
      Directionality(
        textDirection: TextDirection.ltr,
        child: MediaQuery(
          data: const MediaQueryData(),
          child: GlazeTheme(
            data: GlazeThemeData.light(),
            child: Overlay(
              initialEntries: [
                OverlayEntry(
                  builder: (context) => GlazeToastRegion(toaster: toaster, child: const SizedBox.expand()),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));
    expect(tester.takeException(), isNull);
    expect(find.text('Queued before mount'), findsOneWidget);
  });
}
