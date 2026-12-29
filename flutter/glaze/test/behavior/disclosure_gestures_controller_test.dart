// The Collapsible and Toast controllers without a widget: the open funnel,
// the queue's dismiss funnel and the swipe's arithmetic.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

import '../support/writes.dart';

void main() {
  group('CollapsibleController', () {
    late Signal<bool> open;
    late List<(bool, CollapsibleOpenReason, ChangeSource)> log;
    late Signal<bool> disabled;

    CollapsibleController make({bool cancel = false}) {
      open = signal(false);
      disabled = signal(false);
      log = [];
      return CollapsibleController(
        inputs: Readable.constant(
          CollapsibleInputs(
            open: open,
            disabled: disabled,
            onOpenChange: writes(open, (next, d) {
              log.add((next, d.reason, d.source));
              if (cancel) d.cancel();
            }),
          ),
        ),
      );
    }

    test('a trigger press toggles through the funnel with its reason and source', () {
      final c = make();
      expect(c.toggle(source: ChangeSource.keyboard), ChangeOutcome.committed);
      expect(open.peek(), isTrue);
      c.toggle();
      expect(open.peek(), isFalse);
      expect(log, [
        (true, CollapsibleOpenReason.triggerPress, ChangeSource.keyboard),
        (false, CollapsibleOpenReason.triggerPress, ChangeSource.mouse),
      ]);
    });

    test('the callback runs before the write and may cancel', () {
      final c = make(cancel: true);
      expect(c.toggle(), ChangeOutcome.canceled);
      expect(open.peek(), isFalse);
    });

    test('an app write is followed without the callback', () {
      final c = make();
      open.value = true;
      expect(c.open.peek(), isTrue);
      expect(log, isEmpty);
    });

    test('disabled stops the trigger, not code or an agent', () {
      final c = make();
      disabled.value = true;
      expect(c.toggle(), ChangeOutcome.canceled);
      expect(open.peek(), isFalse);
      expect(c.requestOpen(true), ChangeOutcome.committed);
      expect(log.single.$2, CollapsibleOpenReason.imperative);
    });

    test('its own state starts at initialOpen when the caller gives none', () {
      final c = CollapsibleController(inputs: Readable.constant(const CollapsibleInputs()), initialOpen: true);
      expect(c.open.peek(), isTrue);
      c.toggle();
      expect(c.open.peek(), isFalse);
    });

    test('agent actions open, close and toggle with the agent source', () {
      final c = make();
      final target = AgentTarget.of(c, kind: 'collapsible', actions: CollapsibleController.agentActions);
      expect(target.canCall('close'), isFalse);
      target.call('open');
      expect(open.peek(), isTrue);
      expect(target.canCall('open'), isFalse);
      target.call('toggle');
      expect(open.peek(), isFalse);
      expect(log.map((e) => (e.$2, e.$3)).toSet(), {(CollapsibleOpenReason.imperative, ChangeSource.agent)});
    });
  });

  group('ToasterController', () {
    test('show, update and dismiss; an id that is already queued is updated', () {
      final t = ToasterController();
      final id = t.show('Saved', id: 'x');
      t.show('Saved twice', id: 'x');
      expect(t.toasts.peek().single.data.peek().title, 'Saved twice');
      expect(t.update(id, title: 'Done', type: ToastType.success), isTrue);
      expect(t.toasts.peek().single.data.peek().type, ToastType.success);
      expect(t.update('nope', title: 'x'), isFalse);
      expect(t.dismiss(id), isTrue);
      expect(t.toasts.peek(), isEmpty);
      expect(t.dismiss(id), isFalse);
    });

    test('every close asks onDismiss first with the reason; cancel keeps the toast', () {
      final t = ToasterController();
      final log = <(bool, ToastDismissReason, ChangeSource, int)>[];
      var cancel = true;
      t.show(
        'A',
        id: 'a',
        onDismiss: (next, d) {
          log.add((next, d.reason, d.source, t.toasts.peek().length));
          if (cancel) d.cancel();
        },
      );
      expect(t.requestDismiss('a', reason: ToastDismissReason.timeout), ChangeOutcome.canceled);
      expect(t.toasts.peek(), hasLength(1));
      cancel = false;
      expect(
        t.requestDismiss('a', reason: ToastDismissReason.swipe, source: ChangeSource.touch),
        ChangeOutcome.committed,
      );
      expect(t.toasts.peek(), isEmpty);
      expect(log, [
        (false, ToastDismissReason.timeout, ChangeSource.programmatic, 1),
        (false, ToastDismissReason.swipe, ChangeSource.touch, 1),
      ]);
    });

    test('an override that keeps the toast leaves it in the queue', () {
      final t = ToasterController();
      t.show('A', id: 'a', onDismiss: (_, d) => d.override(true));
      expect(t.requestDismiss('a', reason: ToastDismissReason.closePress), ChangeOutcome.overridden);
      expect(t.toasts.peek(), hasLength(1));
    });

    test('a swipe or Escape on a toast that is not dismissible is refused; code is not', () {
      final t = ToasterController();
      t.show('A', id: 'a', dismissible: false);
      expect(t.requestDismiss('a', reason: ToastDismissReason.swipe), ChangeOutcome.canceled);
      expect(t.requestDismiss('a', reason: ToastDismissReason.escapeKey), ChangeOutcome.canceled);
      expect(t.toasts.peek(), hasLength(1));
      expect(t.dismiss('a'), isTrue);
    });

    test('dismissAll closes what it can and counts', () {
      final t = ToasterController();
      t.show('A', id: 'a', onDismiss: (_, d) => d.cancel());
      t.show('B', id: 'b');
      t.show('C', id: 'c');
      expect(t.dismissAll(), 2);
      expect(t.toasts.peek().single.id, 'a');
    });

    test('agent actions: dismiss{id} and dismissAll, with the agent source', () {
      final t = ToasterController();
      final seen = <ChangeSource>[];
      for (final id in ['a', 'b', 'c']) {
        t.show(id, id: id, onDismiss: (_, d) => seen.add(d.source));
      }
      final target = AgentTarget.of(t, kind: 'toaster', actions: ToasterController.agentActions);
      expect(target.actions.map((a) => a.id), ['dismiss', 'dismissAll']);
      expect(target.actions.first.arguments.single.name, 'id');
      target.call('dismiss', {'id': 'b'});
      expect(t.toasts.peek().map((i) => i.id), ['c', 'a']);
      expect(() => target.call('dismiss', {'id': 'b'}), throwsA(isA<AgentCallError>()));
      expect(() => target.call('dismiss'), throwsA(isA<AgentCallError>()));
      target.call('dismissAll');
      expect(t.toasts.peek(), isEmpty);
      expect(seen.toSet(), {ChangeSource.agent});
      expect(target.canCall('dismissAll'), isFalse);
    });
  });

  group('ToastSwipe', () {
    test('directions: toward the edge, and toward the aligned side', () {
      expect(ToastSwipe.directions(top: false), {SwipeDirection.down});
      expect(ToastSwipe.directions(top: true, toRight: true), {SwipeDirection.up, SwipeDirection.right});
    });

    test('offset is free toward a dismissing direction and rubber-banded the other way', () {
      expect(ToastSwipe.offset(30, negativeFree: false, positiveFree: true), 30);
      final resisted = ToastSwipe.offset(-30, negativeFree: false, positiveFree: true);
      expect(resisted, lessThan(0));
      expect(resisted, greaterThan(-ToastSwipe.resistance));
      expect(resisted.abs(), lessThan(30));
      expect(ToastSwipe.offset(-500, negativeFree: false, positiveFree: true), greaterThan(-ToastSwipe.resistance));
    });

    test('a release dismisses past the threshold, or on a flick past the slop', () {
      final dirs = {SwipeDirection.down, SwipeDirection.right};
      SwipeDirection? out(double x, double y, [double vx = 0, double vy = 0]) =>
          ToastSwipe.outcome(x: x, y: y, velocityX: vx, velocityY: vy, directions: dirs);
      expect(out(0, 41), SwipeDirection.down);
      expect(out(0, 39), isNull);
      expect(out(0, 20, 0, 0.35), SwipeDirection.down);
      expect(out(0, 5, 0, 1), isNull, reason: 'under the slop it is a press');
      expect(out(0, -60), isNull, reason: 'the wrong way never dismisses');
      expect(out(45, 0), SwipeDirection.right);
      expect(out(-45, 0), isNull);
    });

    test('exitTravel follows the throw, with a floor', () {
      expect(ToastSwipe.exitTravel(0), 48);
      expect(ToastSwipe.exitTravel(1), greaterThan(ToastSwipe.exitTravel(0.5)));
    });
  });
}
