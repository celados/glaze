// ListboxController without a widget: the funnel per key, one commit with
// the anchor, outside writes.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

import '../support/writes.dart';

List<ListboxOption<String>> _options() => [
  for (final v in ['a', 'b', 'c', 'd']) ListboxOption(v, v.toUpperCase()),
];

void main() {
  test('a superseded press moves no anchor; the inner request decides', () {
    // Uncontrolled: a request made inside the callback has a state to decide.
    late ListboxController<String> c;
    final outcomes = <ChangeOutcome>[];
    c = ListboxController<String>(
      multiple: true,
      inputs: Readable.constant(
        ListboxInputs(
          options: _options(),
          activation: ListboxActivation.manual,
          onValuesChange: (next, d) {
            // Choosing c chooses d instead, through the controller.
            if (next.contains('c')) outcomes.add(c.requestValues({'d'}));
          },
        ),
      ),
    );
    c.press(0);
    expect(c.selected.value, {'a'});
    expect(c.anchor.peek()?.key, 'a');
    c.press(2);
    expect(outcomes, [ChangeOutcome.committed]);
    expect(c.selected.value, {'d'});
    expect(c.anchor.peek(), isNull, reason: 'the selection is not the press\'s, so ranges start over');
  });

  test('a write from outside never calls onValueChange and is followed', () {
    final value = signal<String?>('a');
    var calls = 0;
    final c = ListboxController<String>(
      multiple: false,
      inputs: Readable.constant(
        ListboxInputs(options: _options(), value: value, onValueChange: writes(value, (_, _) => calls++)),
      ),
    );
    final b = c.stateOf('b');
    value.value = 'b';
    expect((b.selected.value, c.tabStop.value, calls), (true, 1, 0));
    c.press(2);
    expect((value.value, calls), ('c', 1));
  });

  test('requestValue reports its outcome', () {
    final value = signal<String?>(null);
    final c = ListboxController<String>(
      multiple: false,
      inputs: Readable.constant(
        ListboxInputs(
          options: _options(),
          value: value,
          onValueChange: writes(value, (n, d) => n == 'd' ? d.cancel() : null),
        ),
      ),
    );
    expect(c.requestValue('b', source: ChangeSource.agent), ChangeOutcome.committed);
    expect(c.requestValue('b'), ChangeOutcome.unchanged);
    expect(c.requestValue('d'), ChangeOutcome.canceled);
    expect(value.value, 'b');
  });

  test('a read-only selection moves no anchor until the app follows with what was asked', () {
    final source = signal<Set<String>>({});
    final shown = computed(() => source.value);
    final asked = <Set<String>>[];
    final c = ListboxController<String>(
      multiple: true,
      inputs: Readable.constant(
        ListboxInputs(options: _options(), values: shown, onValuesChange: (next, _) => asked.add(next)),
      ),
    );
    c.press(1);
    expect(asked, [
      {'b'},
    ]);
    expect(source.value, isEmpty);
    expect(c.anchor.peek(), isNull);
    source.value = {'b'};
    expect(c.anchor.peek()?.key, 'b', reason: 'the app followed with exactly the asked selection');
    c.press(3);
    source.value = {'b', 'x'};
    expect(c.anchor.peek(), isNull, reason: 'the app chose something else, so ranges start over');
  });
}
