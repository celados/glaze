import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const _items = [
  TriggerCandidate(value: 'a', label: 'Alpha node'),
  TriggerCandidate(value: 'b', label: 'Beta device'),
  TriggerCandidate(value: 'c', label: 'Álvaro'),
];

TriggerMenuController _menu(List<GlazeTrigger> triggers) =>
    TriggerMenuController(triggers: Readable.constant(triggers));

void main() {
  const static = GlazeTrigger(char: '@', type: 'node', items: _items);

  test('a trigger opens the menu with every candidate, the first highlighted', () {
    final m = _menu([static]);
    m.update('hi @', 4, edited: true);
    expect(m.open.peek(), isTrue);
    expect(m.items.peek().length, 3);
    expect(m.highlighted.peek(), 0);
    expect(m.match.peek()!.start, 3);
  });

  test('typing filters, ignoring case and accents; no match closes it, backspace reopens it', () {
    final m = _menu([static]);
    m.update('@al', 3, edited: true);
    expect(m.items.peek().map((i) => i.value), ['a', 'c']);
    m.update('@alx', 4, edited: true);
    expect(m.open.peek(), isFalse);
    m.update('@al', 3, edited: true);
    expect(m.open.peek(), isTrue);
  });

  test('a space, the caret leaving, or a text without a trigger closes it', () {
    final m = _menu([static]);
    m.update('@al', 3, edited: true);
    m.update('@al ', 4, edited: true);
    expect(m.open.peek(), isFalse);
    m.update('@al ', 3);
    expect(m.open.peek(), isFalse, reason: 'moving the caret back in does not reopen it');
    m.update('@al', 3, edited: true);
    expect(m.open.peek(), isTrue);
    m.update('@al', 1);
    expect(m.open.peek(), isTrue, reason: 'the caret inside the query still matches the text before it');
    m.update('@al', 0);
    expect(m.open.peek(), isFalse);
    m.update('@al', null);
    expect(m.open.peek(), isFalse);
  });

  test('mid-word, an @ does not open it', () {
    final m = _menu([static]);
    m.update('mail@', 5, edited: true);
    expect(m.open.peek(), isFalse);
  });

  test('arrows loop; highlight and choose', () {
    final m = _menu([static]);
    m.update('@', 1, edited: true);
    m.move(-1);
    expect(m.highlighted.peek(), 2);
    m.move(1);
    expect(m.highlighted.peek(), 0);
    m.highlight(1);
    final choice = m.choose()!;
    expect((choice.item.value, choice.start, choice.end), ('b', 0, 1));
  });

  test('Escape dismisses the match: typing on does not reopen it, a new trigger does', () {
    final m = _menu([static]);
    m.update('@a', 2, edited: true);
    expect(m.dismiss(), isTrue);
    expect(m.open.peek(), isFalse);
    m.update('@al', 3, edited: true);
    expect(m.open.peek(), isFalse);
    m.update('@al @', 5, edited: true);
    expect(m.open.peek(), isTrue);
  });

  test('only the user\'s edit opens it: a caret move or an app write never does', () {
    final m = _menu([static]);
    m.update('@ ', 2, edited: true);
    expect(m.open.peek(), isFalse);
    m.update('@ ', 1);
    expect(m.open.peek(), isFalse, reason: 'the caret back right after the @');
    m.update('@ ', 2);
    m.update('@x', 2);
    expect(m.open.peek(), isFalse, reason: 'an app write (history, a restored draft) with a match');
    m.update('@', 1, edited: true);
    expect(m.open.peek(), isTrue, reason: 'typing the trigger');
    m.update('@ ', 2, edited: true);
    m.update('@', 1, edited: true);
    expect(m.open.peek(), isTrue, reason: 'backspacing into the match after a space');
  });

  test('a live match follows the caret while it stays inside, and closes when it leaves', () {
    final m = _menu([static]);
    m.update('@al x', 3, edited: true);
    expect(m.open.peek(), isTrue);
    m.update('@al x', 2);
    expect(m.open.peek(), isTrue);
    expect(m.query.peek(), 'al', reason: 'a caret move keeps the query as it was');
    m.update('@al x', 5);
    expect(m.open.peek(), isFalse);
    m.update('@al x', 3);
    expect(m.open.peek(), isFalse, reason: 'back in: no edit, no menu');
  });

  test('Escape, then the caret away and back: closed; typing in the dismissed match stays closed', () {
    final m = _menu([static]);
    m.update('@a b', 2, edited: true);
    expect(m.dismiss(), isTrue);
    m.update('@a b', 4);
    m.update('@a b', 2);
    expect(m.open.peek(), isFalse);
    m.update('@ab b', 3, edited: true);
    expect(m.open.peek(), isFalse, reason: 'a dismissed match stays closed through typing');
    m.update(' b', 0, edited: true);
    m.update('@ b', 1, edited: true);
    expect(m.open.peek(), isTrue, reason: 'deleting and retyping the trigger opens it');
  });

  test('the pointer highlights without asking to scroll; a key move and a new list do', () {
    final m = _menu([static]);
    m.update('@', 1, edited: true);
    final first = m.reveal.peek();
    m.highlight(2);
    expect(m.highlighted.peek(), 2);
    expect(m.reveal.peek(), first);
    m.move(1);
    expect(m.reveal.peek(), greaterThan(first));
    final moved = m.reveal.peek();
    m.update('@a', 2, edited: true);
    expect(m.reveal.peek(), greaterThan(moved));
  });

  test('an async loader shows a loading state, and the newest query wins', () async {
    final answers = <String, Completer<List<TriggerCandidate>>>{};
    final asked = <String>[];
    final m = _menu([
      GlazeTrigger.loader(
        char: '@',
        type: 'node',
        load: (q) {
          asked.add(q);
          return (answers[q] = Completer<List<TriggerCandidate>>()).future;
        },
      ),
    ]);
    m.update('@a', 2, edited: true);
    expect(m.loading.peek(), isTrue);
    expect(m.open.peek(), isTrue, reason: 'a loading row shows');
    m.update('@ab', 3, edited: true);
    expect(asked, ['a', 'ab']);
    answers['ab']!.complete(const [TriggerCandidate(value: 'ab', label: 'ab')]);
    await Future<void>.delayed(Duration.zero);
    expect(m.items.peek().single.value, 'ab');
    expect(m.loading.peek(), isFalse);
    answers['a']!.complete(const [TriggerCandidate(value: 'a', label: 'a')]);
    await Future<void>.delayed(Duration.zero);
    expect(m.items.peek().single.value, 'ab', reason: 'the older answer is dropped');
  });

  test('a loader that fails leaves no candidates and no loading', () async {
    final m = _menu([GlazeTrigger.loader(char: '@', type: 'x', load: (q) async => throw StateError('no'))]);
    m.update('@', 1, edited: true);
    await Future<void>.delayed(Duration.zero);
    expect(m.loading.peek(), isFalse);
    expect(m.open.peek(), isFalse);
  });
}
