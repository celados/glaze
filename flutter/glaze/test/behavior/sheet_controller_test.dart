// SheetController without Flutter: input, the funnel, following outside writes.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/src/behavior/agent.dart';
import 'package:glaze/src/behavior/change.dart';
import 'package:glaze/src/behavior/sheet_controller.dart';
import 'package:glaze/src/behavior/snap_points.dart';
import 'package:rill/rill.dart';

void main() {
  late double time;
  late SheetController c;
  late Signal<SheetOptions> options;

  void run([double ms = 2000]) {
    for (var t = 0.0; t < ms && c.moving.peek(); t += 16) {
      time += 16;
      c.frame();
    }
  }

  setUp(() {
    options = signal(
      SheetOptions(
        snapPoints: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)],
        enter: SheetCurve(300, (t) => t),
        exit: SheetCurve(150, (t) => t),
      ),
    );
    time = 0;
    // Uncontrolled: the controller owns the state and writes it itself.
    c = SheetController(options: options, now: () => time, defaultOpen: true);
    c.measure((container: 1000, content: 900));
    c.followOpen(true);
    run();
  });

  test('opens on its first snap point with the time-defined curve', () {
    expect(c.extent.peek(), 400);
    expect(c.moving.peek(), isFalse);
  });

  test('a drag past the middle and a slow release settles on the nearest; one onChange', () {
    final asked = <SnapPoint>[];
    c.onSnapPointChange = (next, _) => asked.add(next);
    c.dragStart(0);
    for (var y = 0.0; y >= -300; y -= 10) {
      time += 16;
      c.dragUpdate(y);
    }
    c.dragEnd(0, source: ChangeSource.touch);
    run();
    expect(c.extent.peek(), 900);
    expect(asked, [const SnapPoint.fraction(0.9)]);
    expect(c.snapPoint.peek(), const SnapPoint.fraction(0.9));
  });

  test('a canceled dismissal: open stays, nothing written, the sheet returns', () {
    var writes = 0;
    final stop = effect(() => c.open.value, (_, _, _) {
      writes++;
    });
    final before = writes;
    c.onOpenChange = (_, d) => d.cancel();
    c.dragStart(0);
    time += 16;
    c.dragUpdate(300);
    c.dragEnd(2000, source: ChangeSource.touch);
    run();
    expect((c.open.peek(), writes - before, c.extent.peek()), (true, 0, 400));
    stop();
  });

  test('Escape on a sheet that is not dismissible nudges and asks nobody', () {
    options.value = SheetOptions(
      snapPoints: const [SnapPoint.fraction(0.4), SnapPoint.fraction(0.9)],
      dismissible: false,
      enter: SheetCurve(300, (t) => t),
      exit: SheetCurve(150, (t) => t),
    );
    var asked = 0;
    c.onOpenChange = (_, _) => asked++;
    expect(c.requestClose(reason: SheetChangeReason.escapeKey, source: ChangeSource.keyboard), ChangeOutcome.canceled);
    expect(c.moving.peek(), isTrue, reason: 'the nudge');
    run();
    expect((asked, c.open.peek(), c.extent.peek()), (0, true, 400));
  });

  test('an outside write is followed without a callback', () {
    // Controlled: the app's source, followed without a callback.
    final snapPoint = signal<SnapPoint>(options.peek().snapPoints.first);
    c = SheetController(options: options, now: () => time, open: signal(true), snapPoint: snapPoint);
    c.measure((container: 1000, content: 900));
    c.followOpen(true);
    run();
    var asked = 0;
    c.onSnapPointChange = (_, _) => asked++;
    snapPoint.value = const SnapPoint.fraction(0.9);
    c.followSnapPoint(c.snapPoint.peek());
    run();
    expect((asked, c.extent.peek()), (0, 900));
  });

  group('a read-only open and snap point (controlled)', () {
    late Signal<bool> openSource;
    late Signal<SnapPoint> snapSource;

    setUp(() {
      openSource = signal(true);
      snapSource = signal(const SnapPoint.fraction(0.4));
      c = SheetController(
        options: options,
        now: () => time,
        open: computed(() => openSource.value),
        snapPoint: computed(() => snapSource.value),
      );
      c.measure((container: 1000, content: 900));
      c.followOpen(true);
      run();
    });

    test('a drag dismissal asks, writes nothing and the sheet returns to the app\'s state', () {
      final asked = <bool>[];
      c.onOpenChange = (next, _) => asked.add(next);
      c.dragStart(0);
      time += 16;
      c.dragUpdate(300);
      c.dragEnd(2000, source: ChangeSource.touch);
      run();
      expect(asked, [false]);
      expect(openSource.value, isTrue);
      expect(c.open.peek(), isTrue);
      expect(c.extent.peek(), 400);
    });

    test('a drag to another detent asks and settles back until the app follows', () {
      final asked = <SnapPoint>[];
      c.onSnapPointChange = (next, _) => asked.add(next);
      c.dragStart(0);
      for (var y = 0.0; y >= -300; y -= 10) {
        time += 16;
        c.dragUpdate(y);
      }
      c.dragEnd(0, source: ChangeSource.touch);
      run();
      expect(asked, [const SnapPoint.fraction(0.9)]);
      expect(c.snapPoint.peek(), const SnapPoint.fraction(0.4));
      expect(c.extent.peek(), 400);
      snapSource.value = const SnapPoint.fraction(0.9);
      c.followSnapPoint(c.snapPoint.peek());
      run();
      expect(c.extent.peek(), 900);
    });

    test('an agent close asks the callback and writes nothing', () {
      final asked = <bool>[];
      c.onOpenChange = (next, _) => asked.add(next);
      final target = AgentTarget.of(c, kind: 'sheet', actions: SheetController.agentActions);
      target.call('close');
      expect(asked, [false]);
      expect(openSource.value, isTrue);
    });
  });
}
