// Ported from vercel-labs/ui packages/core/test/token-input-model.test.ts
// (commit b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE),
// case by case: values and offsets, the codec, createUndoStack. The Dart
// additions at the end cover what the port changed (U+FFFC, `toLabel`).
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';

const _alice = Token(type: 'mention', value: 'alice', label: '@Alice', id: 'a');
const _file = Token(type: 'file', value: 'src/a.ts', label: 'a.ts', id: 'f');

Token _t(Object s) => s as Token;

TokenValue _v(List<Object> segments) => TokenValue.of(segments);

void main() {
  group('values and offsets', () {
    test('normalizing merges strings, drops empty ones and gives tokens ids', () {
      final value = _v(['a', '', 'b', const Token(type: 'x', value: '1', label: 'One'), '', 'c']);
      expect(value.segments, hasLength(3));
      expect(value.segments[0], 'ab');
      expect(_t(value.segments[1]).id, matches(RegExp(r'^t\d+$')));
      expect(_v([_alice]).segments[0], same(_alice));
    });

    test('a repeated id stays with the first token, and the next gets a new one', () {
      final tokens = _v([_alice, _alice]).tokens;
      expect(tokens[0], same(_alice));
      expect(tokens[1].id, isNot('a'));
    });

    test('a generated id skips one a token supplies', () {
      final generated = _v([const Token(type: 'file', value: 'src/a.ts', label: 'a.ts')]).tokens.first;
      final next = 't${int.parse(generated.id!.substring(1)) + 1}';
      final tokens = _v([
        const Token(type: 'file', value: 'src/a.ts', label: 'a.ts'),
        Token(type: 'file', value: 'src/a.ts', label: 'a.ts', id: next),
      ]).tokens;
      expect(tokens[1].id, next);
      expect(tokens[0].id, isNot(next));
    });

    test('a supplied id too large to count past leaves generated ids unique', () {
      _v([const Token(type: 'file', value: 'x', label: 'x', id: 't99999999999999999999')]);
      final first = _v([const Token(type: 'file', value: 'x', label: 'x')]).tokens.first;
      final second = _v([const Token(type: 'file', value: 'x', label: 'x')]).tokens.first;
      expect(first.id, isNot(second.id));
    });

    test('a token counts as one offset', () {
      final value = _v(['hi ', _alice, ' and ', _file]);
      expect(value.length, 10);
      expect(value.offsetText, 'hi $tokenChar and $tokenChar');
      expect(value.tokenAt(3), same(_alice));
      expect(value.offsetOfToken('f'), 9);
    });

    test('slicing keeps whole tokens', () {
      final value = _v(['hi ', _alice, '!']);
      expect(value.slice(2, 4).segments, [' ', _alice]);
      expect(value.slice(4).segments, ['!']);
    });

    test('an edit over a token removes all of it, and edits before it shift it', () {
      final value = _v(['ab', _alice, 'cd']);
      expect(value.replaceRange((start: 1, end: 3), TokenValue.text('X')).segments, ['aXcd']);
      final shifted = value.replaceRange((start: 0, end: 0), TokenValue.text('zz'));
      expect(shifted.offsetOfToken('a'), 4);
      expect(removedTokens(value, value.replaceRange((start: 2, end: 3), TokenValue.empty)), [_alice]);
    });

    test("word deletion stops at tokens, and removes just the token when it's next", () {
      final value = _v(['one ', _alice, 'two three']);
      expect(value.wordBoundary(14, -1), 9);
      expect(value.wordBoundary(8, -1), 5);
      expect(value.wordBoundary(5, -1), 4);
      expect(value.wordBoundary(4, -1), 0);
      expect(value.wordBoundary(4, 1), 5);
    });

    test('line deletion goes to the start of the line', () {
      final value = _v(['one\ntwo']);
      expect(value.lineBoundary(7, -1), 4);
      expect(value.lineBoundary(4, -1), 3);
      expect(value.lineBoundary(0, 1), 3);
    });
  });

  group('codec', () {
    test('tokens are written as links and labels as text', () {
      final value = _v(['Summarize ', _file, ' for ', _alice]);
      expect(toText(value), 'Summarize [@a.ts](file:src/a.ts) for [@@Alice](mention:alice)');
      expect(value.toLabel(), 'Summarize a.ts for @Alice');
    });

    test('labels and values with brackets and parentheses round-trip', () {
      const token = Token(type: 'file', value: 'a (copy).ts', label: '[draft] a\\b', id: 'x');
      final back = fromText(toText(_v([token]))).tokens.single;
      expect((back.type, back.value, back.label), ('file', 'a (copy).ts', '[draft] a\\b'));
      expect(back.id, isNotNull);
    });

    test('text that looks like a token stays text', () {
      final value = _v(['see [@x](y:z) and \\[@q](r:s)']);
      expect(fromText(toText(value)), value);
    });

    test('malformed links are text', () {
      expect(fromText('[@open](type:val').segments, ['[@open](type:val']);
      expect(fromText('[@a](b c:d)').segments, ['[@a](b c:d)']);
    });

    // fromText(toText(value)) is the value, without ids, statuses and data.
    test('any value round-trips through the codec', () {
      var seed = 42;
      double random() => (seed = (seed * 1103515245 + 12345) % (1 << 31)) / (1 << 31);
      const alphabet = ['a', 'b', ' ', '\n', '[', ']', '(', ')', '@', '\\', ':', 'é', '山', '[@', '\\[@'];
      String text() =>
          List.generate((random() * 8).floor(), (_) => alphabet[(random() * alphabet.length).floor()]).join();
      const types = ['mention', 'file', 'skill-run', 'a_b'];
      List<Object> strip(TokenValue value) => [
        for (final s in value.segments) s is Token ? (s.type, s.value, s.label) : s,
      ];
      for (var run = 0; run < 3000; run++) {
        final segments = <Object>[];
        for (var i = (random() * 6).floor(); i > 0; i--) {
          segments.add(
            random() < 0.5
                ? text()
                : Token(
                    type: types[(random() * types.length).floor()],
                    value: text(),
                    label: text(),
                    status: random() < 0.3 ? TokenStatus.pending : null,
                    data: random() < 0.3 ? const {'run': 'running'} : null,
                  ),
          );
        }
        final value = _v(segments);
        expect(strip(fromText(toText(value))), strip(value), reason: value.toString());
      }
    });

    test('a long run of backslashes round-trips without stalling', () {
      final slashes = '\\' * 200000;
      final value = _v(['${slashes}x[@', _alice]);
      final watch = Stopwatch()..start();
      final text = toText(value);
      expect(watch.elapsedMilliseconds, lessThan(500));
      expect(fromText(text).segments.first, value.segments.first);
    });

    test('a custom codec writes and reads its own format', () {
      final slack = TokenCodec(
        format: (token) => '<@${token.value}>',
        parse: (text) => TokenValue.of([
          for (final part in text.split(RegExp(r'(?=<@\w+>)|(?<=<@\w+>)')))
            if (RegExp(r'^<@(\w+)>$').firstMatch(part) case final m?)
              Token(type: 'mention', value: m[1]!, label: '@${m[1]}')
            else
              part,
        ]),
      );
      final value = _v(['hi ', _alice]);
      expect(toText(value, slack), 'hi <@alice>');
      expect(toText(fromText('hi <@bob>', slack), slack), 'hi <@bob>');
      expect(defaultTokenCodec.escape, isNotNull);
    });
  });

  group('createUndoStack', () {
    test('typing within the delay joins one entry', () {
      final stack = UndoStack<String>('');
      stack.record('a', group: 'insert', time: 0);
      stack.record('ab', group: 'insert', time: 100);
      stack.record('abc', group: 'insert', time: 200);
      expect(stack.undo(), '');
      expect(stack.canUndo, isFalse);
    });

    test('a pause starts a new entry', () {
      final stack = UndoStack<String>('');
      stack.record('a', group: 'insert', time: 0);
      stack.record('ab', group: 'insert', time: 700);
      expect(stack.undo(), 'a');
    });

    test('another kind of edit starts a new entry, and an edit without a group is its own', () {
      final stack = UndoStack<String>('');
      stack.record('ab', group: 'insert', time: 0);
      stack.record('a', group: 'delete', time: 10);
      stack.record('a@x', time: 20);
      stack.record('a@xy', group: 'insert', time: 30);
      expect(stack.undo(), 'a@x');
      expect(stack.undo(), 'a');
      expect(stack.undo(), 'ab');
    });

    test('sealing ends the group', () {
      final stack = UndoStack<String>('');
      stack.record('a', group: 'insert', time: 0);
      stack.seal();
      stack.record('ab', group: 'insert', time: 10);
      expect(stack.undo(), 'a');
    });

    test('redo walks forward, and a new edit drops what was undone', () {
      final stack = UndoStack<String>('');
      stack.record('a');
      stack.record('b');
      expect(stack.undo(), 'a');
      expect(stack.redo(), 'b');
      stack.undo();
      stack.record('c');
      expect(stack.canRedo, isFalse);
    });

    test('options given as a getter apply when they change after creation', () {
      var limit = 100;
      final stack = UndoStack<int>(0, options: () => UndoStackOptions(limit: limit));
      limit = 1;
      stack.record(1);
      stack.record(2);
      expect(stack.undo(), 1);
      expect(stack.canUndo, isFalse);
    });

    test('the limit drops the oldest entries', () {
      final stack = UndoStack<int>(0, options: () => const UndoStackOptions(limit: 2));
      for (var value = 1; value <= 5; value++) {
        stack.record(value);
      }
      expect(stack.undo(), 4);
      expect(stack.undo(), 3);
      expect(stack.undo(), isNull);
    });

    test('map rewrites every entry without adding one', () {
      final stack = UndoStack<String>('a');
      stack.record('b');
      stack.map((state) => state.toUpperCase());
      expect(stack.undo(), 'A');
    });
  });

  group('what the port changed', () {
    test('U+FFFC is the projection, so a string cannot hold it', () {
      expect(_v(['a${tokenChar}b']).segments, ['ab']);
    });

    test('toLabel writes a token as it shows: the trigger and the label', () {
      const node = Token(type: 'node', value: 'n', label: 'Node', data: {'trigger': '@'});
      expect(_v(['hi ', node]).toLabel(), 'hi @Node');
      expect(toText(_v(['hi ', node])), 'hi [@Node](node:n)');
    });

    test('values are equal when text and tokens are, and tokens are the same by id and fields', () {
      expect(_v(['a', _alice]), _v(['a', _alice]));
      expect(_v(['a', _alice]), isNot(_v(['a', _alice.copyWith(label: 'Al')])));
    });

    test('line boundary at the start stays at the start', () {
      expect(_v(['\nabc']).lineBoundary(0, -1), 0);
    });
  });

  group('editing', () {
    test('a token next to the caret is removed whole by a character or a word deletion', () {
      final value = _v(['one ', _alice, ' two']);
      expect(planDeletion(value, caretAt(5), DeleteUnit.character, forward: false)?.range, (start: 4, end: 5));
      expect(planDeletion(value, caretAt(4), DeleteUnit.word, forward: true)?.range, (start: 4, end: 5));
    });

    test('a word deletion removes the word, and a token is a word of its own', () {
      final value = _v(['one ', _alice, 'two three']);
      expect(planDeletion(value, caretAt(14), DeleteUnit.word, forward: false)?.range, (start: 9, end: 14));
      expect(planDeletion(value, caretAt(8), DeleteUnit.word, forward: false)?.range, (start: 5, end: 8));
    });

    test('a line deletion goes to the start of the line over tokens', () {
      final value = _v(['ab\ncd ', _alice, ' ef']);
      expect(planDeletion(value, caretAt(10), DeleteUnit.line, forward: false)?.range, (start: 3, end: 10));
    });

    test('a selection is removed as it is, and a plain character is the platform\'s', () {
      final value = _v(['abc']);
      expect(planDeletion(value, (start: 0, end: 2), DeleteUnit.character, forward: false)?.range, (start: 0, end: 2));
      expect(planDeletion(value, caretAt(2), DeleteUnit.character, forward: false), isNull);
      expect(planDeletion(value, caretAt(2), DeleteUnit.character, forward: false, handleCharacters: true)?.range, (
        start: 1,
        end: 2,
      ));
    });

    test('copying a range writes the codec text, or the labels', () {
      const node = Token(id: 'n', type: 'node', value: 'n1', label: 'Node', data: {'trigger': '@'});
      final value = _v(['hi ', node, '!']);
      expect(copyTextOf(value, (start: 1, end: 5)), 'i [@Node](node:n1)!');
      expect(copyTextOf(value, (start: 1, end: 5), asLabels: true), 'i @Node!');
    });

    test('a typing run is one undo step, a token removal its own, and a new word starts one', () {
      final history = TokenHistory(TokenValue.empty);
      history.record(_v(['h']), selection: caretAt(1), group: 'insert', at: 0, typed: 'h', time: 0);
      history.record(_v(['hi']), selection: caretAt(2), group: 'insert', at: 1, typed: 'i', time: 10);
      history.record(_v(['hi ']), selection: caretAt(3), group: 'insert', at: 2, typed: ' ', time: 20);
      history.record(_v(['hi y']), selection: caretAt(4), group: 'insert', at: 3, typed: 'y', time: 30);
      history.record(_v(['hi y', _alice]), selection: caretAt(5), time: 40);
      history.record(_v(['hi y']), selection: caretAt(4), time: 50);
      expect(history.undo()?.value, _v(['hi y', _alice]));
      expect(history.undo()?.value, _v(['hi y']));
      expect(history.undo()?.value, _v(['hi ']));
      expect(history.undo()?.value, TokenValue.empty);
      expect(history.undo(), isNull);
      expect(history.redo()?.value, _v(['hi ']));
    });

    test('an edit that changes nothing adds no step', () {
      final history = TokenHistory(TokenValue.empty);
      history.record(_v(['a']));
      history.record(_v(['a']));
      expect(history.undo()?.value, TokenValue.empty);
    });
  });
}
