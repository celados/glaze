// The change funnel (behavior-layer.md section 3, falsifier 4): the re-entry
// table, cancel and override, outside writes, and rill's revision through a
// real task conditioned on `Unchanged` (rill v0.6.0 replaced `Task.expect`).
import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

enum _Why implements ChangeReason {
  press;

  @override
  String get vocabulary => 'item-press';
  @override
  bool get isDismissal => false;
}

ChangeOutcome _ask<T>(ChangeFunnel<T, _Why> f, T next) =>
    f.request(next, reason: _Why.press, source: ChangeSource.mouse);

/// Whether a task that requires [target] `Unchanged` from before [change] may
/// still publish after it.
Future<bool> _publishesAfter(Signal<Object?> target, void Function() change) async {
  final scope = Scope();
  final gate = Completer<void>();
  final sink = signal(0);
  final run = scope.slot().run((task) async {
    final asked = Unchanged(target);
    await gate.future;
    return task.publish((tx) {
      tx.require(asked);
      tx.set(sink, 1);
    });
  });
  await Future<void>.value();
  change();
  gate.complete();
  final outcome = await run;
  scope.dispose();
  return switch (outcome) {
    Done<bool>(:final value) => value,
    _ => false,
  };
}

void main() {
  group('re-entry table (current A, outer asks B)', () {
    test('inside, a request for B (an echo): inner unchanged and uncounted; outer committed; final B', () {
      final s = signal('A');
      late ChangeFunnel<String, _Why> f;
      var calls = 0;
      ChangeOutcome? inner;
      f = ChangeFunnel(
        s,
        onChange: (next, d) {
          calls++;
          inner = _ask(f, 'B');
        },
      );
      expect(_ask(f, 'B'), ChangeOutcome.committed);
      expect((inner, calls, s.value), (ChangeOutcome.unchanged, 1, 'B'));
    });

    test('inside, a request for A (undo): inner unchanged but counted; outer superseded; final A', () {
      final s = signal('A');
      late ChangeFunnel<String, _Why> f;
      var calls = 0;
      ChangeOutcome? inner;
      f = ChangeFunnel(
        s,
        onChange: (next, d) {
          calls++;
          inner = _ask(f, 'A');
        },
      );
      expect(_ask(f, 'B'), ChangeOutcome.superseded);
      expect((inner, calls, s.value), (ChangeOutcome.unchanged, 1, 'A'));
    });

    test('inside, a request for C: its own callback, committed; outer superseded; final C', () {
      final s = signal('A');
      late ChangeFunnel<String, _Why> f;
      final calls = <String>[];
      ChangeOutcome? inner;
      f = ChangeFunnel(
        s,
        onChange: (next, d) {
          calls.add(next);
          if (next == 'B') inner = _ask(f, 'C');
        },
      );
      expect(_ask(f, 'B'), ChangeOutcome.superseded);
      expect((inner, calls.join(), s.value), (ChangeOutcome.committed, 'BC', 'C'));
    });

    test('inside, a request on another key: independent; both written', () {
      final s = signal('A');
      final other = signal(0);
      final g = ChangeFunnel<int, _Why>(other, onChange: (_, _) {});
      ChangeOutcome? inner;
      final f = ChangeFunnel<String, _Why>(s, onChange: (next, d) => inner = _ask(g, 1));
      expect(_ask(f, 'B'), ChangeOutcome.committed);
      expect((inner, s.value, other.value), (ChangeOutcome.committed, 'B', 1));
    });
  });

  group('outcomes', () {
    test('a request for the current value calls nothing', () {
      var calls = 0;
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>(s, onChange: (_, _) => calls++);
      expect((_ask(f, 'A'), calls), (ChangeOutcome.unchanged, 0));
    });

    test('cancel writes nothing; it wins over an override', () {
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>(
        s,
        onChange: (_, d) => d
          ..override('C')
          ..cancel(),
      );
      expect((_ask(f, 'B'), s.value), (ChangeOutcome.canceled, 'A'));
    });

    test('the last override wins; an override to next is committed', () {
      final s = signal('A');
      var to = 'C';
      final f = ChangeFunnel<String, _Why>(
        s,
        onChange: (_, d) => d
          ..override('X')
          ..override(to),
      );
      expect((_ask(f, 'B'), s.value), (ChangeOutcome.overridden, 'C'));
      to = 'D';
      expect((_ask(f, 'D'), s.value), (ChangeOutcome.committed, 'D'));
    });

    test('an override to the current value is not lost: overridden, the value stays, no reader wakes', () {
      final s = signal('A');
      final seen = <String>[];
      final stop = effect(() => s.value, (v, _, _) {
        seen.add(v);
      });
      final f = ChangeFunnel<String, _Why>(s, onChange: (_, d) => d.override('A'));
      expect((_ask(f, 'B'), s.value), (ChangeOutcome.overridden, 'A'));
      expect(seen, ['A']);
      stop();
    });

    test('a throwing callback leaves no request in flight', () {
      final s = signal('A');
      var calls = 0;
      var fail = true;
      final f = ChangeFunnel<String, _Why>(
        s,
        onChange: (_, _) {
          calls++;
          if (fail) throw StateError('boom');
        },
      );
      expect(() => _ask(f, 'B'), throwsStateError);
      expect(s.value, 'A');
      fail = false;
      // Not taken for an echo of the failed request: the callback runs again.
      expect(_ask(f, 'B'), ChangeOutcome.committed);
      expect((calls, s.value), (2, 'B'));
    });

    test('a write from outside never reaches the callback', () {
      final s = signal('A');
      var calls = 0;
      final f = ChangeFunnel<String, _Why>(s, onChange: (_, _) => calls++);
      s.value = 'Z';
      batch(() => s.value = 'Y');
      expect(calls, 0);
      expect(_ask(f, 'B'), ChangeOutcome.committed);
      expect(calls, 1);
    });

    test('details carry the reason and the source; the enum switches exhaustively', () {
      final s = signal('A');
      String? got;
      final f = ChangeFunnel<String, _Why>(
        s,
        onChange: (_, d) => got = switch (d.reason) {
          _Why.press => '${d.reason.vocabulary} ${d.source.name}',
        },
      );
      f.request('B', reason: _Why.press, source: ChangeSource.agent);
      expect(got, 'item-press agent');
    });
  });

  group('rill revision through a task conditioned on Unchanged', () {
    test('a cancel does not invalidate a task that expects the signal', () async {
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>(s, onChange: (_, d) => d.cancel());
      expect(await _publishesAfter(s, () => _ask(f, 'B')), isTrue);
      expect(s.value, 'A');
    });

    test('an override to the current value does not invalidate it', () async {
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>(s, onChange: (_, d) => d.override('A'));
      expect(await _publishesAfter(s, () => _ask(f, 'B')), isTrue);
    });

    test('an undo asked inside the callback (A, then A) does not invalidate it', () async {
      final s = signal('A');
      late ChangeFunnel<String, _Why> f;
      f = ChangeFunnel(s, onChange: (_, _) => _ask(f, 'A'));
      expect(await _publishesAfter(s, () => _ask(f, 'B')), isTrue);
    });

    test('A to C to A in one batch does invalidate it (C3a)', () async {
      final s = signal('A');
      expect(
        await _publishesAfter(s, () {
          batch(() {
            s.value = 'C';
            s.value = 'A';
          });
        }),
        isFalse,
      );
      expect(s.value, 'A');
    });

    test('a committed change invalidates it', () async {
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>(s);
      expect(await _publishesAfter(s, () => _ask(f, 'B')), isFalse);
    });
  });

  group('a controlled key (a read-only Readable the app owns)', () {
    test('asks the callback and writes nothing: committed means asked and not canceled', () {
      final source = signal('A');
      final shown = computed(() => source.value);
      final asked = <String>[];
      final f = ChangeFunnel<String, _Why>.controlled(shown, onChange: (next, _) => asked.add(next));
      expect(f.writes, isFalse);
      expect(_ask(f, 'B'), ChangeOutcome.committed);
      expect(asked, ['B']);
      expect(shown.peek(), 'A');
      source.value = 'B';
      expect(shown.peek(), 'B');
    });

    test('a Signal given as the value is never written either', () {
      final s = signal('A');
      final f = ChangeFunnel<String, _Why>.controlled(s);
      expect((f.writes, _ask(f, 'B'), s.value), (false, ChangeOutcome.committed, 'A'));
    });

    test('a request for what the readable shows is unchanged, with no callback', () {
      final shown = computed(() => 'A');
      var calls = 0;
      final f = ChangeFunnel<String, _Why>.controlled(shown, onChange: (_, _) => calls++);
      expect((_ask(f, 'A'), calls), (ChangeOutcome.unchanged, 0));
    });

    test('cancel and override are reported as for an owned key; nothing is written', () {
      final shown = computed(() => 1);
      final f = ChangeFunnel<int, _Why>.controlled(
        shown,
        onChange: (next, d) => next == 2 ? d.cancel() : d.override(next * 10),
      );
      expect(_ask(f, 2), ChangeOutcome.canceled);
      expect(_ask(f, 3), ChangeOutcome.overridden);
      expect(shown.peek(), 1);
    });

    test('a request made inside the callback still supersedes the outer one', () {
      final shown = computed(() => 'A');
      late ChangeFunnel<String, _Why> f;
      final outcomes = <ChangeOutcome>[];
      f = ChangeFunnel.controlled(
        shown,
        onChange: (next, _) {
          if (next == 'B') outcomes.add(_ask(f, 'C'));
        },
      );
      expect(_ask(f, 'B'), ChangeOutcome.superseded);
      expect(outcomes, [ChangeOutcome.committed]);
    });

    test('the controller picks the key statically: controlled follows the app, uncontrolled writes', () {
      final own = signal('A');
      final app = signal('X');
      final f = ChangeFunnel<String, _Why>(own);
      f.controlled = null;
      expect((f.writes, _ask(f, 'B'), own.value), (true, ChangeOutcome.committed, 'B'));
      expect(f.current.peek(), 'B');
      expect(() => f.controlled = app, throwsA(isA<AssertionError>()), reason: 'a swap after mount asserts');
    });
  });
}
