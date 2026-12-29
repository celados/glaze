// Ported from vercel-labs/ui (UI SDK) packages/core/test/trigger-match.test.ts,
// commit b4dbe88209ecf4dc555225f630268095f510ad49, Apache-2.0; see NOTICE.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';

const _mention = TriggerRule(char: '@');
const _command = TriggerRule(char: '/', boundary: TriggerBoundary.start);

// The match for text that ends at the caret, as `query@start` or null.
String? _match(String text, [List<TriggerRule> rules = const [_mention], int offset = 0]) {
  final found = findTriggerMatch(text, offset, rules);
  return found == null ? null : '${found.match.trigger}${found.match.query}@${found.match.start}';
}

void main() {
  group('findTriggerMatch', () {
    const matches = <(String, String)>[
      ('@', '@@0'),
      ('@al', '@al@0'),
      ('hi @al', '@al@3'),
      ('hi @José', '@José@3'),
      ('hi @山田', '@山田@3'),
      ('@mañana', '@mañana@0'),
      ('(@al', '@al@1'),
      ('[@al', '@al@1'),
      ('"@al', '@al@1'),
      ('￼@al', '@al@1'),
      ('line\n@al', '@al@5'),
      ('a.b-c_d @x.y-z_w', '@x.y-z_w@8'),
    ];
    for (final (text, expected) in matches) {
      test('matches ${text.replaceAll('\n', '\\n')} as $expected', () => expect(_match(text), expected));
    }

    const misses = <(String, String)>[
      ('mail@al', "mid-word, a word trigger doesn't match"),
      ('@ al', 'a trigger followed by whitespace is text'),
      ('@al ', 'a space ends a query without spaces'),
      ('@al\n', 'a new line ends it'),
      ('@a!b', 'punctuation ends it'),
      ('hello', 'no trigger'),
      ('', 'nothing'),
    ];
    for (final (text, why) in misses) {
      test("doesn't match ${text.replaceAll('\n', '\\n')}: $why", () => expect(_match(text), isNull));
    }

    test('the nearest trigger before the caret wins', () => expect(_match('@ann @bo'), '@bo@5'));

    test('a full-width trigger an input method committed matches', () {
      expect(_match('＠al'), '@al@0');
      expect(_match('x ／m', [const TriggerRule(char: '/')]), '/m@2');
    });

    test('boundary start matches only at offset 0, so a leading space escapes it', () {
      expect(_match('/mod', [_command]), '/mod@0');
      expect(_match(' /mod', [_command]), isNull);
      expect(_match('a /mod', [_command]), isNull);
    });

    test('boundary line matches at the start of any line', () {
      const rule = TriggerRule(char: '/', boundary: TriggerBoundary.line);
      expect(_match('one\n/x', [rule]), '/x@4');
      expect(_match('one /x', [rule]), isNull);
    });

    test('boundary anywhere matches mid-word', () {
      expect(_match('mail@al', [const TriggerRule(char: '@', boundary: TriggerBoundary.anywhere)]), '@al@4');
    });

    test('spaces allow phrases, and a number caps the words', () {
      const any = TriggerRule(char: '@', spaces: true);
      expect(_match('@next wed', [any]), '@next wed@0');
      expect(_match('@next ', [any]), '@next @0');
      expect(_match('@a  b', [any]), isNull);
      const two = TriggerRule(char: '@', spaces: 2);
      expect(_match('@a b', [two]), '@a b@0');
      expect(_match('@a b ', [two]), '@a b @0');
      expect(_match('@a b c', [two]), isNull);
    });

    test('a multi-character trigger matches', () {
      expect(_match('see [[Page', [const TriggerRule(char: '[[')]), '[[Page@4');
    });

    test('triggers with regex characters are matched literally', () {
      expect(_match('x ]a', [const TriggerRule(char: ']')]), ']a@2');
      expect(_match('x -a', [TriggerRule(char: '-', pattern: RegExp('[a-z]'))]), '-a@2');
      expect(_match('x .*a', [const TriggerRule(char: '.*')]), '.*a@2');
    });

    test('maxLength ends a long query', () {
      expect(_match('@abcd', [const TriggerRule(char: '@', maxLength: 3)]), isNull);
      expect(_match('@abc', [const TriggerRule(char: '@', maxLength: 3)]), '@abc@0');
    });

    test('the offset says where the text starts, and an unknown character before it is no boundary', () {
      expect(_match(' @al', [_mention], 10), '@al@11');
      expect(_match('@al', [_mention], 10), isNull);
    });

    test('a token reads as U+FFFC and ends a query', () => expect(_match('@al￼b'), isNull));

    test('reports which rule matched', () {
      expect(findTriggerMatch('hi /x', 0, [_mention, const TriggerRule(char: '/')])?.rule, 1);
    });
  });

  group('isValidQuery and isAtBoundary', () {
    test('an empty query is valid', () => expect(isValidQuery('', _mention), isTrue));

    test('a word trigger needs whitespace or an opener before it', () {
      expect(isAtBoundary('a @', 2, 0, TriggerBoundary.word), isTrue);
      expect(isAtBoundary('a@', 1, 0, TriggerBoundary.word), isFalse);
    });

    test('lookBehind covers the longest query and trigger plus the boundary character', () {
      expect(lookBehind([_mention, const TriggerRule(char: '[[', maxLength: 80)]), 83);
    });

    test('normalizes full-width triggers without moving offsets', () {
      expect(normalizeTriggerText('＠＃／'), '@#/');
    });
  });

  group('mapDismissed', () {
    const dismissed = DismissedMatch(trigger: '@', start: 3, end: 6);

    test('an edit before shifts it', () {
      expect(
        mapDismissed(dismissed, start: 0, end: 0, inserted: 2),
        const DismissedMatch(trigger: '@', start: 5, end: 8),
      );
      expect(
        mapDismissed(dismissed, start: 0, end: 2, inserted: 0),
        const DismissedMatch(trigger: '@', start: 1, end: 4),
      );
    });

    test('typing at its end or inside grows it', () {
      expect(
        mapDismissed(dismissed, start: 6, end: 6, inserted: 3),
        const DismissedMatch(trigger: '@', start: 3, end: 9),
      );
      expect(
        mapDismissed(dismissed, start: 5, end: 6, inserted: 0),
        const DismissedMatch(trigger: '@', start: 3, end: 5),
      );
    });

    test('deleting or replacing the trigger clears it', () {
      expect(mapDismissed(dismissed, start: 3, end: 4, inserted: 0), isNull);
      expect(mapDismissed(dismissed, start: 2, end: 4, inserted: 1), isNull);
    });

    test('an edit after it leaves it', () {
      expect(mapDismissed(dismissed, start: 10, end: 12, inserted: 5), same(dismissed));
    });

    test('random edits never leave a range that ends before its trigger', () {
      var seed = 7;
      double random() {
        seed = (seed * 1103515245 + 12345) % (1 << 31);
        return seed / (1 << 31);
      }

      for (var run = 0; run < 2000; run++) {
        DismissedMatch? range = const DismissedMatch(trigger: '@', start: 5, end: 9);
        for (var step = 0; step < 10 && range != null; step++) {
          final start = (random() * 20).floor();
          final end = start + (random() * 4).floor();
          range = mapDismissed(range, start: start, end: end, inserted: (random() * 4).floor());
          if (range != null) expect(range.end, greaterThanOrEqualTo(range.start + range.trigger.length));
        }
      }
    });
  });
}
