// Slice B of behavior-layer.md: RawSheet over the ported sheet machine.
// Falsifier 2 (no build while the sheet moves), falsifier 3 (the hand-off
// splits every delta, never jumps, ends on lift, keeps Flutter's physics),
// the funnel, back, semantics, and a runApp-style mount.
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/raw.dart';
import 'package:glaze/src/raw/sheet.dart' as raw show debugHandoffSplit;
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';
import 'package:rill_test/rill_test.dart';

import 'support/writes.dart';

const _window = Size(400, 800);
const _rowHeight = 50.0;
const _header = 60.0;

/// Build counters: the raw builder, a stable subtree (the header) and each row.
class _Counts {
  int builder = 0;
  int header = 0;
  final rows = <int, int>{};
  void reset() {
    builder = 0;
    header = 0;
    rows.clear();
  }

  int get rowTotal => rows.values.fold(0, (a, b) => a + b);
}

class _Header extends StatelessWidget {
  const _Header(this.counts);
  final _Counts counts;
  @override
  Widget build(BuildContext context) {
    counts.header++;
    return const SizedBox(
      height: _header,
      child: Center(child: Text('Header')),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row(this.index, this.counts, this.taps);
  final int index;
  final _Counts counts;
  final List<int> taps;
  @override
  Widget build(BuildContext context) {
    counts.rows[index] = (counts.rows[index] ?? 0) + 1;
    return GestureDetector(
      onTap: () => taps.add(index),
      child: SizedBox(height: _rowHeight, child: Text('Row $index')),
    );
  }
}

class _Harness {
  _Harness({
    this.items = 100,
    this.reverse = false,
    this.physics,
    this.onOpenChange,
    this.onSnapPointChange,
    this.controlled = true,
  });

  /// Controlled: the app's signals, written in the callbacks. Not: the sheet
  /// owns its state (an override has something to write).
  final bool controlled;
  final int items;
  final bool reverse;
  final ScrollPhysics? physics;
  final GlazeChangeCallback<bool, SheetChangeReason>? onOpenChange;
  final GlazeChangeCallback<SnapPoint, SheetChangeReason>? onSnapPointChange;
  final open = signal(true);
  final snapPoint = signal<SnapPoint>(const SnapPoint.fraction(0.4));
  final counts = _Counts();
  final taps = <int>[];
  final navigator = GlobalKey<NavigatorState>();
  late RawSheetScope scope;
  SheetController get controller => scope.controller;
  ScrollPosition get list => scope.scrollController.position;

  Widget sheet() => RawSheet(
    edge: SheetEdge.bottom,
    open: controlled ? open : null,
    defaultOpen: true,
    snapPoint: controlled ? snapPoint : null,
    defaultSnapPoint: const SnapPoint.fraction(0.4),
    snapPoints: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)],
    onOpenChange: controlled ? writes(open, onOpenChange) : onOpenChange,
    onSnapPointChange: controlled ? writes(snapPoint, onSnapPointChange) : onSnapPointChange,
    scrim: const Color(0x66000000),
    semanticLabel: 'Sheet',
    builder: (context, scope) {
      this.scope = scope;
      counts.builder++;
      return ColoredBox(
        color: const Color(0xFFFFFFFF),
        child: Column(
          children: [
            _Header(counts),
            Expanded(
              child: ListView.builder(
                controller: scope.scrollController,
                reverse: reverse,
                physics: physics,
                itemCount: items,
                itemExtent: _rowHeight,
                itemBuilder: (context, i) => _Row(i, counts, taps),
              ),
            ),
          ],
        ),
      );
    },
  );

  /// A WidgetsApp with the sheet on a pushed route over a home route.
  Widget app() => WidgetsApp(
    navigatorKey: navigator,
    color: const Color(0xFF000000),
    pageRouteBuilder: <T>(settings, builder) =>
        PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
    home: const SizedBox.expand(),
    builder: (context, child) => child!,
  );

  Future<void> pump(WidgetTester tester, {bool mountApp = false}) async {
    tester.view
      ..devicePixelRatio = 1
      ..physicalSize = _window;
    addTearDown(tester.view.reset);
    final widget = Directionality(
      textDirection: TextDirection.ltr,
      child: MediaQuery(
        data: const MediaQueryData(size: _window),
        child: TapRegionSurface(child: sheet()),
      ),
    );
    if (mountApp) {
      await tester.mountApp(widget);
    } else {
      await tester.pumpWidget(widget);
    }
    await tester.pumpAndSettle();
  }

  /// The sheet's top edge on screen.
  double top(WidgetTester tester) => tester.getTopLeft(find.byType(_Header)).dy;
}

double _detent(double f) => _window.height * f;

void main() {
  tearDown(() => raw.debugHandoffSplit = null);

  testWidgets('opens to its first snap point; hit tests and semantics follow the transform', (tester) async {
    final semantics = tester.ensureSemantics();
    final h = _Harness();
    await h.pump(tester);
    expect(h.controller.extent.peek(), _detent(0.4));
    expect(h.top(tester), _window.height - _detent(0.4));
    // A tap lands on the row under it at the middle detent.
    await tester.tapAt(Offset(10, _window.height - _detent(0.4) + _header + _rowHeight * 2 + 10));
    expect(h.taps, [2]);
    final node = tester.getSemantics(find.bySemanticsLabel('Sheet'));
    final rect = MatrixUtils.transformRect(_toRoot(node), node.rect);
    expect(rect.top, _window.height - _detent(0.4));
    semantics.dispose();
  });

  group('falsifier 2: nothing builds while only the sheet moves', () {
    testWidgets('a 60-frame touch drag on the header, a fling and the settle', (tester) async {
      final h = _Harness();
      await h.pump(tester);
      h.counts.reset();
      final g = await tester.startGesture(Offset(200, h.top(tester) + _header / 2), kind: PointerDeviceKind.touch);
      var frames = 0;
      for (var i = 0; i < 60; i++) {
        await g.moveBy(const Offset(0, -6));
        await tester.pump(const Duration(milliseconds: 16));
        frames++;
      }
      // The last moves are fast: a fling up.
      await g.moveBy(const Offset(0, -30));
      await tester.pump(const Duration(milliseconds: 8));
      await g.up();
      while (h.controller.moving.peek()) {
        await tester.pump(const Duration(milliseconds: 16));
        frames++;
      }
      expect(h.controller.extent.peek(), _detent(0.9));
      // ignore: avoid_print
      print(
        'falsifier 2 (header drag): $frames frames; builds: '
        'builder ${h.counts.builder}, header ${h.counts.header}, rows ${h.counts.rowTotal}',
      );
      expect((h.counts.builder, h.counts.header, h.counts.rowTotal), (0, 0, 0));
    });

    testWidgets('a drag that starts on a row: the sheet moves, then the list scrolls; '
        'visible rows never rebuild', (tester) async {
      final h = _Harness();
      await h.pump(tester);
      final visible = {...h.counts.rows.keys};
      h.counts.reset();
      final g = await tester.startGesture(
        Offset(200, h.top(tester) + _header + 3 * _rowHeight),
        kind: PointerDeviceKind.touch,
      );
      // 40 frames move only the sheet (6px each: 240px, below the largest).
      for (var i = 0; i < 40; i++) {
        await g.moveBy(const Offset(0, -6));
        await tester.pump(const Duration(milliseconds: 16));
      }
      final onlySheet = (h.counts.builder, h.counts.header, h.counts.rowTotal);
      expect(h.list.pixels, 0);
      // 40 more frames: the sheet reaches its largest, then the list scrolls.
      for (var i = 0; i < 40; i++) {
        await g.moveBy(const Offset(0, -6));
        await tester.pump(const Duration(milliseconds: 16));
      }
      await g.up();
      await tester.pumpAndSettle();
      expect(h.list.pixels, greaterThan(0));
      final rebuiltVisible = {for (final i in visible) i: h.counts.rows[i] ?? 0}..removeWhere((_, n) => n == 0);
      final newRows = h.counts.rows.keys.where((i) => !visible.contains(i)).length;
      // ignore: avoid_print
      print(
        'falsifier 2 (row drag): sheet-only phase builds $onlySheet; after scrolling: '
        'builder ${h.counts.builder}, header ${h.counts.header}, visible rows rebuilt $rebuiltVisible, '
        'new rows built $newRows',
      );
      expect(onlySheet, (0, 0, 0));
      expect((h.counts.builder, h.counts.header), (0, 0));
      expect(rebuiltVisible, isEmpty);
    });
  });

  group('falsifier 3: the hand-off', () {
    testWidgets('one continuous gesture: up expands then scrolls, down scrolls back then collapses; '
        'every update splits exactly; no jump; ends on lift', (tester) async {
      final h = _Harness();
      await h.pump(tester);
      final splits = <(double, double)>[];
      raw.debugHandoffSplit = (sheet, scroll) => splits.add((sheet, scroll));
      final extents = <double>[h.controller.extent.peek()];
      final pixels = <double>[h.list.pixels];
      const step = 30.0;
      final g = await tester.startGesture(
        Offset(200, h.top(tester) + _header + 2 * _rowHeight),
        kind: PointerDeviceKind.touch,
      );
      Future<void> frame(double dy) async {
        await g.moveBy(Offset(0, dy));
        await tester.pump(const Duration(milliseconds: 16));
        extents.add(h.controller.extent.peek());
        pixels.add(h.list.pixels);
      }

      for (var i = 0; i < 20; i++) {
        await frame(-step); // up 600: the arena's accepting move (30) starts the drag; sheet 320 → 720, list 0 → 170
      }
      expect(h.controller.extent.peek(), _detent(0.9));
      final scrolled = h.list.pixels;
      // Flutter's drag recognizer (DragStartBehavior.start) delivers no update
      // for the move that wins the arena: the same for any Scrollable.
      expect(scrolled, closeTo(20 * step - step - 400, 0.01));
      for (var i = 0; i < 24; i++) {
        await frame(step); // down 720: list back to 0, then the sheet 720 → 170
      }
      expect(h.list.pixels, 0);
      expect(h.controller.extent.peek(), closeTo(_detent(0.9) - (24 * step - scrolled), 0.01));

      // Every update: the sheet's and the list's shares sum to the pointer's
      // delta, and only an update that crosses the boundary moves both.
      final sums = [for (final (s, l) in splits) s + l];
      expect(sums, hasLength(19 + 24));
      for (final s in sums) {
        expect(s.abs(), closeTo(step, 0.01));
      }
      final crossings = splits.where((x) => x.$1 != 0 && x.$2 != 0).length;
      expect(crossings, 2, reason: 'one split update each way');

      // No jump: per frame the sheet and the list together move by the
      // pointer's step, never more. A jump is displacement the finger did not
      // make; the threshold is the finger's own per-frame travel.
      for (var i = 1; i < extents.length; i++) {
        final moved = (extents[i] - extents[i - 1]).abs() + (pixels[i] - pixels[i - 1]).abs();
        expect(moved, lessThanOrEqualTo(step + 0.01), reason: 'frame $i');
      }

      // Lift: the sheet settles (nearest: back to 0.4) in a bounded number of
      // frames and then nothing runs.
      await g.up();
      var settle = 0;
      while (h.controller.moving.peek() && settle < 120) {
        await tester.pump(const Duration(milliseconds: 16));
        settle++;
      }
      // ignore: avoid_print
      print(
        'falsifier 3: ${splits.length} updates, crossings $crossings, max per-frame travel '
        '${[for (var i = 1; i < extents.length; i++) (extents[i] - extents[i - 1]).abs() + (pixels[i] - pixels[i - 1]).abs()].reduce((a, b) => a > b ? a : b)}'
        ', settle frames $settle',
      );
      expect(settle, lessThan(60));
      expect(h.controller.extent.peek(), _detent(0.4));
      expect(tester.binding.hasScheduledFrame, isFalse);
      expect(h.open.peek(), isTrue);
    });

    testWidgets("Flutter's physics stay: the list's position keeps the physics it was given", (tester) async {
      for (final physics in [const ClampingScrollPhysics(), const BouncingScrollPhysics()]) {
        final h = _Harness(physics: physics);
        await h.pump(tester);
        expect(h.list.physics.runtimeType, physics.runtimeType);
        await tester.pumpWidget(const SizedBox());
      }
    });

    testWidgets('a fling of the content at the largest snap point coasts with Flutter physics', (tester) async {
      final h = _Harness();
      await h.pump(tester);
      h.snapPoint.value = const SnapPoint.fraction(0.9);
      await tester.pumpAndSettle();
      await tester.fling(find.text('Row 3'), const Offset(0, -200), 2000);
      await tester.pump();
      expect(h.list.activity, isA<BallisticScrollActivity>());
      await tester.pumpAndSettle();
      expect(h.list.pixels, greaterThan(200));
      expect(h.controller.extent.peek(), _detent(0.9));
    });

    testWidgets('a list too short to scroll still expands the sheet', (tester) async {
      final h = _Harness(items: 3);
      await h.pump(tester);
      await tester.timedDrag(find.text('Row 1'), const Offset(0, -300), const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(h.controller.extent.peek(), _detent(0.9));
    });

    testWidgets('reverse: true hands off at its own start', (tester) async {
      final h = _Harness(reverse: true);
      await h.pump(tester);
      final row = Offset(200, h.top(tester) + _header + 30);
      await tester.timedDragFrom(row, const Offset(0, -300), const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(h.controller.extent.peek(), _detent(0.9));
      // Down at the largest: a reversed list's shrink end is its max extent;
      // the content scrolls first, then the sheet would follow.
      final before = h.list.pixels;
      await tester.timedDragFrom(row, const Offset(0, -150), const Duration(milliseconds: 400));
      await tester.pumpAndSettle();
      expect(h.list.pixels, lessThanOrEqualTo(before), reason: 'up at the largest: the content takes it');
      await tester.timedDragFrom(row, const Offset(0, 100), const Duration(milliseconds: 400));
      await tester.pumpAndSettle();
      expect(h.list.pixels, greaterThan(before));
      expect(h.controller.extent.peek(), _detent(0.9));
    });

    testWidgets('iOS bouncing: overscrolled at the start, a reversed drag brings the content back first', (
      tester,
    ) async {
      final h = _Harness(physics: const BouncingScrollPhysics());
      await h.pump(tester);
      h.list.jumpTo(300);
      await tester.pump();
      // A fast fling down: the content coasts to its start and bounces past it.
      await tester.fling(find.text('Row 8'), const Offset(0, 250), 4000);
      double minPixels = h.list.pixels;
      for (var i = 0; i < 40 && h.list.pixels >= 0; i++) {
        await tester.pump(const Duration(milliseconds: 8));
        if (h.list.pixels < minPixels) minPixels = h.list.pixels;
      }
      expect(h.list.pixels, lessThan(0), reason: 'the bounce overscrolled the start');
      final extent = h.controller.extent.peek();
      final splits = <(double, double)>[];
      raw.debugHandoffSplit = (sheet, scroll) => splits.add((sheet, scroll));
      final g = await tester.startGesture(const Offset(200, 700), kind: PointerDeviceKind.touch);
      for (var i = 0; i < 10; i++) {
        await g.moveBy(const Offset(0, -10));
        await tester.pump(const Duration(milliseconds: 16));
      }
      await g.up();
      await tester.pumpAndSettle();
      // While overscrolled, the content takes the deltas; the sheet only after.
      final firstSheet = splits.indexWhere((s) => s.$1 != 0);
      expect(firstSheet, isNot(0));
      expect(h.list.pixels, greaterThanOrEqualTo(0));
      expect(h.controller.extent.peek(), greaterThanOrEqualTo(extent));
    });

    testWidgets('a touch during a settle catches the sheet where it is', (tester) async {
      final h = _Harness();
      await h.pump(tester);
      // Fling up from the header: settles toward 0.9.
      await tester.fling(find.text('Header'), const Offset(0, -80), 1500);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 48));
      expect(h.controller.moving.peek(), isTrue);
      final caught = h.controller.extent.peek();
      final g = await tester.startGesture(Offset(200, h.top(tester) + _header + 20), kind: PointerDeviceKind.touch);
      await tester.pump(const Duration(milliseconds: 16));
      expect(h.controller.moving.peek(), isFalse, reason: 'the down stops the settle');
      expect(h.controller.extent.peek(), closeTo(caught, 40));
      final held = h.controller.extent.peek();
      await tester.pump(const Duration(milliseconds: 100));
      expect(h.controller.extent.peek(), held, reason: 'held where caught');
      await g.up();
      await tester.pumpAndSettle();
    });
  });

  group('the funnel', () {
    testWidgets('a canceled drag dismissal writes nothing and the sheet returns to its snap point', (tester) async {
      var asked = 0;
      final h = _Harness(
        onOpenChange: (next, d) {
          asked++;
          expect((next, d.reason, d.source), (false, SheetChangeReason.drag, ChangeSource.touch));
          d.cancel();
        },
      );
      await h.pump(tester);
      var writes = 0;
      final stop = effect(() => h.open.value, (_, _, _) {
        writes++;
      });
      final before = writes;
      await tester.fling(find.text('Header'), const Offset(0, 200), 2000);
      await tester.pumpAndSettle();
      expect(asked, 1);
      expect(writes, before, reason: 'no write, no notification');
      expect(h.open.peek(), isTrue);
      expect(h.controller.extent.peek(), _detent(0.4));
      stop();
    });

    testWidgets('a canceled snap point change settles back; an override lands elsewhere', (tester) async {
      var cancel = true;
      final h = _Harness(
        controlled: false,
        onSnapPointChange: (next, d) {
          if (cancel) {
            d.cancel();
          } else {
            d.override(const SnapPoint.fraction(0.4));
          }
        },
      );
      await h.pump(tester);
      await tester.fling(find.text('Header'), const Offset(0, -100), 1500);
      await tester.pumpAndSettle();
      expect(h.controller.snapPoint.peek(), const SnapPoint.fraction(0.4));
      expect(h.controller.extent.peek(), _detent(0.4));
      cancel = false;
      await tester.fling(find.text('Header'), const Offset(0, -100), 1500);
      await tester.pumpAndSettle();
      expect(h.controller.extent.peek(), _detent(0.4));
    });

    testWidgets('a write from outside is programmatic: no callback, the sheet follows', (tester) async {
      var asked = 0;
      final h = _Harness(onOpenChange: (_, _) => asked++, onSnapPointChange: (_, _) => asked++);
      await h.pump(tester);
      h.snapPoint.value = const SnapPoint.fraction(0.9);
      await tester.pumpAndSettle();
      expect(h.controller.extent.peek(), _detent(0.9));
      h.open.value = false;
      await tester.pumpAndSettle();
      expect(h.controller.extent.peek(), 0);
      expect(asked, 0);
    });

    testWidgets('a 60-frame drag calls onSnapPointChange at most once', (tester) async {
      var asked = 0;
      final h = _Harness(onSnapPointChange: (_, _) => asked++);
      await h.pump(tester);
      final g = await tester.startGesture(Offset(200, h.top(tester) + 10), kind: PointerDeviceKind.touch);
      for (var i = 0; i < 60; i++) {
        await g.moveBy(const Offset(0, -6));
        await tester.pump(const Duration(milliseconds: 16));
      }
      await g.up();
      await tester.pumpAndSettle();
      expect(asked, 1);
      expect(h.snapPoint.peek(), const SnapPoint.fraction(0.9));
    });
  });

  group('back', () {
    for (final cancel in [true, false]) {
      testWidgets('system back reaches the funnel (cancel: $cancel); the host route stays', (tester) async {
        final reasons = <SheetChangeReason>[];
        final h = _Harness(
          onOpenChange: (next, d) {
            reasons.add(d.reason);
            if (cancel) d.cancel();
          },
        );
        tester.view
          ..devicePixelRatio = 1
          ..physicalSize = _window;
        addTearDown(tester.view.reset);
        await tester.pumpWidget(h.app());
        unawaited(h.navigator.currentState!.push(PageRouteBuilder<void>(pageBuilder: (_, _, _) => h.sheet())));
        await tester.pumpAndSettle();
        expect(h.navigator.currentState!.canPop(), isTrue);
        await tester.binding.handlePopRoute();
        await tester.pumpAndSettle();
        expect(reasons, [SheetChangeReason.back]);
        expect(h.open.peek(), cancel);
        expect(h.navigator.currentState!.canPop(), isTrue, reason: 'the host route stays');
      });
    }
  });

  testWidgets('screen reader actions: Expand / Collapse / Close by state; a snap point change is announced', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    final announcements = <Object?>[];
    tester.binding.defaultBinaryMessenger.setMockDecodedMessageHandler<Object?>(
      SystemChannels.accessibility,
      (message) async => announcements.add(message),
    );
    final details = <(SheetChangeReason, ChangeSource)>[];
    final h = _Harness(onSnapPointChange: (_, d) => details.add((d.reason, d.source)));
    await h.pump(tester);
    Set<String> labels() {
      final node = tester.getSemantics(find.bySemanticsLabel('Sheet'));
      final ids = node.getSemanticsData().customSemanticsActionIds ?? const [];
      return {for (final id in ids) CustomSemanticsAction.getAction(id)!.label!};
    }

    expect(labels(), {'Expand', 'Close'});
    final node = tester.getSemantics(find.bySemanticsLabel('Sheet'));
    final expand = node.getSemanticsData().customSemanticsActionIds!.firstWhere(
      (id) => CustomSemanticsAction.getAction(id)!.label == 'Expand',
    );
    tester.binding.performSemanticsAction(
      SemanticsActionEvent(
        type: SemanticsAction.customAction,
        viewId: tester.view.viewId,
        nodeId: node.id,
        arguments: expand,
      ),
    );
    await tester.pumpAndSettle();
    expect(details, [(SheetChangeReason.semanticAction, ChangeSource.accessibility)]);
    expect(h.controller.extent.peek(), _detent(0.9));
    expect(labels(), {'Collapse', 'Close'});
    expect(announcements.toString(), contains('Expanded'));
    semantics.dispose();
  });

  testWidgets('configuration lands in the frame it changes in: snap points and dismissible, no catch-up frame', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    tester.view
      ..devicePixelRatio = 1
      ..physicalSize = _window;
    addTearDown(tester.view.reset);
    final config = signal((snaps: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)], dismissible: false));
    final asked = <SnapPoint>[];
    final open = signal(true);
    late SheetController controller;
    var builds = 0;
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: MediaQuery(
          data: const MediaQueryData(size: _window),
          child: TapRegionSurface(
            child: Reactive(
              builder: (context) => RawSheet(
                edge: SheetEdge.bottom,
                open: open,
                onOpenChange: writes(open),
                snapPoints: config.value.snaps,
                dismissible: config.value.dismissible,
                onSnapPointChange: (next, _) => asked.add(next),
                semanticLabel: 'Sheet',
                builder: (context, scope) {
                  builds++;
                  controller = scope.controller;
                  return const SizedBox.expand();
                },
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    SemanticsData data() => tester.getSemantics(find.bySemanticsLabel('Sheet')).getSemanticsData();
    Set<String> labels() => {
      for (final id in data().customSemanticsActionIds ?? const <int>[]) CustomSemanticsAction.getAction(id)!.label!,
    };
    expect(labels(), {'Expand'}, reason: 'not dismissible: no Close');
    final before = builds;
    config.value = (
      snaps: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.6), SnapPoint.fraction(0.9)],
      dismissible: true,
    );
    await tester.pump();
    // One frame: the controller derived its snap points and Close is offered.
    expect(labels(), {'Expand', 'Close'});
    expect(controller.expandTarget, const SnapPoint.fraction(0.6));
    expect(controller.extent.peek(), _detent(0.4), reason: 'at rest, derived from the resting snap point');
    expect(builds, before + 1, reason: 'one build for the new configuration');
    final expand = data().customSemanticsActionIds!.firstWhere(
      (id) => CustomSemanticsAction.getAction(id)!.label == 'Expand',
    );
    tester.binding.performSemanticsAction(
      SemanticsActionEvent(
        type: SemanticsAction.customAction,
        viewId: tester.view.viewId,
        nodeId: tester.getSemantics(find.bySemanticsLabel('Sheet')).id,
        arguments: expand,
      ),
    );
    await tester.pumpAndSettle();
    expect(asked, [const SnapPoint.fraction(0.6)]);
    expect(controller.extent.peek(), _detent(0.6));
    semantics.dispose();
  });

  testWidgets('mounted the way runApp mounts: no write during the first build; opens after the first frame', (
    tester,
  ) async {
    final h = _Harness();
    final order = <String>[];
    final stop = effect(() => h.open.value, (_, _, _) {
      order.add('open read');
    });
    await h.pump(tester, mountApp: true);
    order.add('settled');
    expect(tester.takeException(), isNull);
    expect(h.controller.extent.peek(), _detent(0.4));
    expect(order.last, 'settled');
    stop();
  });
}

Matrix4 _toRoot(SemanticsNode node) {
  final m = Matrix4.identity();
  SemanticsNode? n = node;
  while (n != null && n.parent != null) {
    final t = n.transform;
    if (t != null) m.leftMultiply(t);
    n = n.parent;
  }
  return m;
}

void unawaited(Future<void> f) {}
