// The composer's token editing, every action of UI SDK's "A Thousand Small
// Weathers" sink (TokenInput + TriggerMenu): the draft is a TokenValue, the
// field only shows it, and each edit (typing, an input method, deletions,
// words and lines, copy, cut, paste, undo, redo, select all) is an operation
// on the value. Real keys on a macOS platform override, real mouse kinds
// where the pointer matters.
import 'package:flutter/foundation.dart' show TargetPlatform, debugDefaultTargetPlatformOverride;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart' show tokenChar;
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _nodes = GlazeTrigger(
  char: '@',
  type: 'node',
  items: [
    GlazeTriggerItem(value: 'n1', label: 'Node Alpha', icon: iconFile),
    GlazeTriggerItem(value: 'n2', label: 'Node Beta', icon: iconFile),
    GlazeTriggerItem(value: 'd1', label: 'Device Gamma', icon: iconImage),
  ],
);

const _size = Size(420, 300);
const _p = tokenChar;

Token _node(String id, String value, String label) =>
    Token(id: id, type: 'node', value: value, label: label, data: const {'trigger': '@'});

final _alpha = _node('ta', 'n1', 'Node Alpha');
final _beta = _node('tb', 'n2', 'Node Beta');

Widget _composer({
  Signal<TokenValue>? value,
  Signal<String>? text,
  GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend,
  Readable<InputMessageStatus>? status,
  Signal<List<QueuedMessage>>? queue,
  bool steer = false,
  TokenCopy copy = TokenCopy.codec,
  TokenCodec? codec,
}) => SizedBox(
  width: _size.width,
  height: _size.height,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.bottomCenter,
          child: SizedBox(
            width: 380,
            child: GlazeInputMessage(
              value: value,
              onValueChange: writeThrough<TokenValue, InputChangeReason>(value),
              text: text,
              onTextChange: writeThrough<String, InputChangeReason>(text),
              triggers: const [_nodes],
              onSend: onSend,
              status: status,
              queue: queue,
              onQueueChange: writeThrough<List<QueuedMessage>, InputMessageQueueReason>(queue),
              steer: steer,
              copy: copy,
              codec: codec ?? defaultTokenCodec,
            ),
          ),
        ),
      ),
    ],
  ),
);

TextEditingController _field(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText)).controller;

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
}

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pumpAndSettle();
}

Future<void> _chord(
  WidgetTester tester,
  LogicalKeyboardKey key, {
  bool meta = false,
  bool alt = false,
  bool shift = false,
}) async {
  if (meta) await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
  if (alt) await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
  if (shift) await tester.sendKeyDownEvent(LogicalKeyboardKey.shift);
  await tester.sendKeyEvent(key);
  if (shift) await tester.sendKeyUpEvent(LogicalKeyboardKey.shift);
  if (alt) await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
  if (meta) await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
  await tester.pumpAndSettle();
}

String? _clipboard;

void _mockClipboard(WidgetTester tester) {
  _clipboard = null;
  tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
    if (call.method == 'Clipboard.setData') {
      _clipboard = (call.arguments as Map)['text'] as String?;
    } else if (call.method == 'Clipboard.getData') {
      return <String, dynamic>{'text': _clipboard};
    } else if (call.method == 'Clipboard.hasStrings') {
      return <String, dynamic>{'value': _clipboard != null};
    }
    return null;
  });
  addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
}

void _macOS() {
  debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
  addTearDown(() => debugDefaultTargetPlatformOverride = null);
}

void _select(WidgetTester tester, int base, [int? extent]) =>
    _field(tester).selection = TextSelection(baseOffset: base, extentOffset: extent ?? base);

// The ids of the draft's tokens.
List<String?> _ids(Signal<TokenValue> value) => [for (final t in value.peek().tokens) t.id];

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  Future<Signal<TokenValue>> pump(
    WidgetTester tester,
    List<Object> initial, {
    TokenCopy copy = TokenCopy.codec,
    GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend,
  }) async {
    final value = signal(TokenValue.of(initial));
    await pumpGlaze(
      tester,
      _composer(value: value, copy: copy, onSend: onSend),
      size: _size,
    );
    await _focus(tester);
    // The caret at the end (a tap puts it where it lands).
    _select(tester, value.peek().length);
    await tester.pump();
    return value;
  }

  testWidgets('type and choose tokens: the draft is the value, and the send carries it', (tester) async {
    final value = signal(TokenValue.empty);
    final sent = <InputMessageSend>[];
    await pumpGlaze(
      tester,
      _composer(value: value, onSend: (m, _) => sent.add(m)),
      size: _size,
    );
    await _focus(tester);
    await tester.enterText(find.byType(EditableText), 'ask @');
    await tester.pumpAndSettle();
    await _key(tester, LogicalKeyboardKey.arrowDown);
    await _key(tester, LogicalKeyboardKey.enter);
    await tester.enterText(find.byType(EditableText), 'ask $_p please');
    await tester.pumpAndSettle();
    final token = value.peek().tokens.single;
    expect((token.type, token.value, token.label, token.trigger), ('node', 'n2', 'Node Beta', '@'));
    expect(value.peek().segments, ['ask ', token, ' please']);
    final draft = value.peek();
    await _key(tester, LogicalKeyboardKey.enter);
    // The send's parts are the value (trimmed), its text the plain projection.
    expect(sent.single.parts, draft.trimmed());
    expect(sent.single.parts.segments[1], same(token));
    expect(sent.single.text, 'ask @Node Beta please');
  });

  testWidgets('Backspace and Delete remove a whole token', (tester) async {
    _macOS();
    final value = await pump(tester, ['a ', _alpha, ' b ', _beta, ' c']);
    // After the first token (offset 3): Backspace removes it, not a part of it.
    _select(tester, 3);
    await tester.pump();
    await _key(tester, LogicalKeyboardKey.backspace);
    expect(value.peek().segments, ['a  b ', _beta, ' c']);
    // Before the second token (offset 5): Delete removes it.
    _select(tester, 5);
    await tester.pump();
    await _key(tester, LogicalKeyboardKey.delete);
    expect(value.peek().segments, ['a  b  c']);
    expect(_field(tester).text, 'a  b  c');
    expect(_field(tester).selection, const TextSelection.collapsed(offset: 5));
  });

  testWidgets('Option+Backspace deletes a word, and a token is one word', (tester) async {
    _macOS();
    final value = await pump(tester, ['one ', _alpha, 'two three']);
    // From the end: "three", then "two", then the token alone, then "one ".
    await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
    expect(value.peek().segments, ['one ', _alpha, 'two ']);
    await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
    expect(value.peek().segments, ['one ', _alpha]);
    await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
    expect(value.peek().segments, ['one ']);
    await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
    expect(value.peek().isEmpty, isTrue);
  });

  testWidgets('Option+Delete deletes the next word, a token next to it as one', (tester) async {
    _macOS();
    final value = await pump(tester, ['ab ', _alpha, ' cd ef']);
    _select(tester, 0);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.delete, alt: true);
    expect(value.peek().segments, [' ', _alpha, ' cd ef']);
    // Past the space, a deletion stops at the token (a word of its own); the
    // next one removes just it.
    await _chord(tester, LogicalKeyboardKey.delete, alt: true);
    expect(value.peek().segments, [_alpha, ' cd ef']);
    await _chord(tester, LogicalKeyboardKey.delete, alt: true);
    expect(value.peek().segments, [' cd ef']);
  });

  testWidgets('Cmd+Backspace deletes to the start of the line, over tokens', (tester) async {
    _macOS();
    final value = await pump(tester, ['first\nsee ', _alpha, ' and ', _beta, ' now']);
    await _chord(tester, LogicalKeyboardKey.backspace, meta: true);
    expect(value.peek().segments, ['first\n']);
    expect(value.peek().tokens, isEmpty);
    // At the line's edge it takes the newline across.
    await _chord(tester, LogicalKeyboardKey.backspace, meta: true);
    expect(value.peek().segments, ['first']);
  });

  testWidgets('select across text and tokens, copy: the clipboard has the codec text', (tester) async {
    _macOS();
    _mockClipboard(tester);
    await pump(tester, ['hi ', _alpha, ' and ', _beta, '!']);
    // From "i " through the second token.
    _select(tester, 1, 10);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
    expect(_clipboard, 'i [@Node Alpha](node:n1) and [@Node Beta](node:n2)');
  });

  testWidgets('paste that: the tokens come back, with fresh ids', (tester) async {
    _macOS();
    _mockClipboard(tester);
    final value = await pump(tester, ['hi ', _alpha, ' and ', _beta, '!']);
    _select(tester, 0, 11);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
    expect(_clipboard, 'hi [@Node Alpha](node:n1) and [@Node Beta](node:n2)!');
    _select(tester, 11);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyV, meta: true);
    await tester.pump();
    await tester.pumpAndSettle();
    final tokens = value.peek().tokens;
    expect([for (final t in tokens) t.value], ['n1', 'n2', 'n1', 'n2']);
    expect(tokens.map((t) => t.id).toSet(), hasLength(4), reason: 'the pasted ones have ids of their own');
    expect(value.peek().toLabel(), 'hi @Node Alpha and @Node Beta!hi @Node Alpha and @Node Beta!');
    // They are tokens again, with the trigger and the glyph of their type.
    expect(tokens[2].trigger, '@');
    expect(tokens[2].glyph, iconFile);
    expect(find.textContaining('@Node Alpha', findRichText: true), findsNWidgets(2));
  });

  testWidgets('cut removes the selection and puts the codec text on the clipboard', (tester) async {
    _macOS();
    _mockClipboard(tester);
    final value = await pump(tester, ['a ', _alpha, ' b']);
    _select(tester, 1, 4);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyX, meta: true);
    expect(_clipboard, ' [@Node Alpha](node:n1) ');
    expect(value.peek().segments, ['ab']);
    expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
    // Undo puts the token back.
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().segments, ['a ', _alpha, ' b']);
  });

  testWidgets('copy: label puts the labels on the clipboard', (tester) async {
    _macOS();
    _mockClipboard(tester);
    await pump(tester, ['see ', _alpha, ' and ', _beta], copy: TokenCopy.label);
    _select(tester, 0, 11);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
    expect(_clipboard, 'see @Node Alpha and @Node Beta');
  });

  testWidgets('undo restores a deleted token, and redo removes it again', (tester) async {
    _macOS();
    final value = await pump(tester, ['a ', _alpha, ' b']);
    _select(tester, 3);
    await tester.pump();
    await _key(tester, LogicalKeyboardKey.backspace);
    expect(value.peek().segments, ['a  b']);
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().segments, ['a ', _alpha, ' b']);
    expect(value.peek().tokens.single, same(_alpha), reason: 'the very token, with its id and data');
    expect(_field(tester).text, 'a $_p b');
    expect(find.textContaining('@Node Alpha', findRichText: true), findsOneWidget);
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true, shift: true);
    expect(value.peek().segments, ['a  b']);
    expect(find.textContaining('@Node Alpha', findRichText: true), findsNothing);
  });

  testWidgets('typing is one undo step per word run, and undo reaches the start', (tester) async {
    _macOS();
    final value = signal(TokenValue.empty);
    await pumpGlaze(tester, _composer(value: value), size: _size);
    await _focus(tester);
    for (final text in ['h', 'hi', 'hi ', 'hi y', 'hi yo']) {
      await tester.enterText(find.byType(EditableText), text);
      await tester.pump();
    }
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().offsetText, 'hi ');
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().isEmpty, isTrue);
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true, shift: true);
    expect(value.peek().offsetText, 'hi ');
  });

  testWidgets('an IME composing session around tokens leaves the tokens intact', (tester) async {
    _macOS();
    final value = await pump(tester, [_alpha, ' and ', _beta]);
    TextEditingValue ime(String text, {int? caret, TextRange composing = TextRange.empty}) => TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: caret ?? text.length),
      composing: composing,
    );
    // Pinyin after the last token: "n", "ni", then the commit.
    tester.testTextInput.updateEditingValue(ime('$_p and $_p n', composing: const TextRange(start: 7, end: 8)));
    await tester.pump();
    expect(value.peek().segments, [_alpha, ' and ', _beta, ' n']);
    tester.testTextInput.updateEditingValue(ime('$_p and $_p ni', composing: const TextRange(start: 7, end: 9)));
    await tester.pump();
    tester.testTextInput.updateEditingValue(ime('$_p and $_p 你'));
    await tester.pump();
    expect(value.peek().segments, [_alpha, ' and ', _beta, ' 你']);
    expect(identical(value.peek().tokens[0], _alpha), isTrue);
    expect(identical(value.peek().tokens[1], _beta), isTrue);
    expect(_field(tester).value.composing, TextRange.empty);
    // Composing before the first token, at the start.
    tester.testTextInput.updateEditingValue(
      ime('z$_p and $_p 你', caret: 1, composing: const TextRange(start: 0, end: 1)),
    );
    await tester.pump();
    tester.testTextInput.updateEditingValue(ime('中$_p and $_p 你', caret: 1));
    await tester.pump();
    expect(value.peek().segments, ['中', _alpha, ' and ', _beta, ' 你']);
    expect(_ids(value), ['ta', 'tb']);
    // The whole composition was one undo step.
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().segments, [_alpha, ' and ', _beta, ' 你']);
  });

  testWidgets('select all, then typing replaces everything, tokens included', (tester) async {
    _macOS();
    final value = await pump(tester, ['a ', _alpha, ' b ', _beta]);
    await _chord(tester, LogicalKeyboardKey.keyA, meta: true);
    expect(_field(tester).selection, const TextSelection(baseOffset: 0, extentOffset: 7));
    await tester.enterText(find.byType(EditableText), 'x');
    await tester.pumpAndSettle();
    expect(value.peek().segments, ['x']);
    expect(_field(tester).text, 'x');
    // Undo brings everything back.
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().segments, ['a ', _alpha, ' b ', _beta]);
  });

  testWidgets('an arrow steps over a token in one move, and the caret never lands inside', (tester) async {
    _macOS();
    await pump(tester, ['a', _alpha, 'b']);
    _select(tester, 3);
    await tester.pump();
    await _key(tester, LogicalKeyboardKey.arrowLeft);
    expect(_field(tester).selection, const TextSelection.collapsed(offset: 2));
    await _key(tester, LogicalKeyboardKey.arrowLeft);
    expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
    await _key(tester, LogicalKeyboardKey.arrowRight);
    await _key(tester, LogicalKeyboardKey.arrowRight);
    expect(_field(tester).selection, const TextSelection.collapsed(offset: 3));
  });

  testWidgets('a real mouse press on a row inserts, and Cmd+Z takes the token back', (tester) async {
    _macOS();
    final value = signal(TokenValue.empty);
    await pumpGlaze(tester, _composer(value: value), size: _size);
    await _focus(tester);
    await tester.enterText(find.byType(EditableText), '@');
    await tester.pumpAndSettle();
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: tester.getCenter(find.text('Device Gamma')));
    await tester.pump();
    await mouse.down(tester.getCenter(find.text('Device Gamma')));
    await mouse.up();
    await tester.pumpAndSettle();
    await mouse.removePointer();
    expect(value.peek().tokens.single.value, 'd1');
    await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
    expect(value.peek().segments, ['@']);
  });

  group('the draft as text and as a value', () {
    testWidgets('text holds codec text with triggers; setting it back keeps the tokens, with their glyph', (
      tester,
    ) async {
      final text = signal('see [@Node Beta](node:n2) now');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      expect(find.textContaining('@Node Beta', findRichText: true), findsOneWidget);
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconFile), findsOneWidget);
      await tester.enterText(find.byType(EditableText), 'see $_p now!');
      await tester.pumpAndSettle();
      expect(text.peek(), 'see [@Node Beta](node:n2) now!');
    });

    testWidgets('a value written by the app shows, and the app\'s callback can cancel an edit', (tester) async {
      final value = signal(TokenValue.of(['a ', _alpha]));
      final calls = <TokenValue>[];
      await pumpGlaze(
        tester,
        SizedBox(
          width: 380,
          child: GlazeInputMessage(
            value: value,
            triggers: const [_nodes],
            onValueChange: (next, details) {
              calls.add(next);
              details.cancel();
            },
          ),
        ),
        size: _size,
      );
      await _focus(tester);
      expect(find.textContaining('@Node Alpha', findRichText: true), findsOneWidget);
      await tester.enterText(find.byType(EditableText), 'a $_p!');
      await tester.pumpAndSettle();
      expect(calls.single.segments, ['a ', _alpha, '!']);
      expect(value.peek().segments, ['a ', _alpha], reason: 'canceled: the draft stays');
      expect(_field(tester).text, 'a $_p');
      value.value = TokenValue.of([_beta]);
      await tester.pumpAndSettle();
      expect(_field(tester).text, _p);
    });

    testWidgets('a custom codec writes the clipboard and reads the paste', (tester) async {
      _macOS();
      _mockClipboard(tester);
      final slack = TokenCodec(
        format: (t) => '<@${t.value}>',
        parse: (text) => TokenValue.of([
          for (final part in text.split(RegExp(r'(?=<@\w+>)|(?<=<@\w+>)')))
            if (RegExp(r'^<@(\w+)>$').firstMatch(part) case final m?)
              Token(type: 'node', value: m[1]!, label: 'Node ${m[1]}')
            else
              part,
        ]),
      );
      final value = signal(TokenValue.of(['hi ', _alpha]));
      await pumpGlaze(
        tester,
        _composer(value: value, codec: slack),
        size: _size,
      );
      await _focus(tester);
      await _chord(tester, LogicalKeyboardKey.keyA, meta: true);
      await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
      expect(_clipboard, 'hi <@n1>');
      _clipboard = 'to <@n2>';
      _select(tester, 0, 4);
      await tester.pump();
      await _chord(tester, LogicalKeyboardKey.keyV, meta: true);
      await tester.pumpAndSettle();
      expect(value.peek().toLabel(), 'to @Node n2');
    });
  });

  group('queued messages keep the value', () {
    testWidgets('dispatch, steer and edit carry the very value', (tester) async {
      _macOS();
      final value = signal(TokenValue.of(['ping ', _alpha]));
      final queue = signal(const <QueuedMessage>[]);
      final status = signal(InputMessageStatus.streaming);
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(value: value, queue: queue, status: status, steer: true, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      // Cmd+Enter steers the draft into the running reply.
      await _chord(tester, LogicalKeyboardKey.enter, meta: true);
      expect(sent.single.parts.segments, ['ping ', _alpha]);
      expect(sent.single.text, 'ping @Node Alpha');
      expect(value.peek().isEmpty, isTrue);
      // Enter queues; the queued row holds the value.
      value.value = TokenValue.of(['again ', _beta]);
      await tester.pumpAndSettle();
      await _key(tester, LogicalKeyboardKey.enter);
      final item = queue.peek().single;
      expect(item.parts.segments, ['again ', _beta]);
      expect(item.text, 'again @Node Beta');
      status.value = InputMessageStatus.idle;
      await tester.pump(const Duration(milliseconds: 400));
      expect(sent.last.parts.segments, ['again ', _beta]);
      expect(sent.last.queuedId, item.id);
    });
  });

  testWidgets('goldens: the chips in a draft after a paste', (tester) async {
    _macOS();
    _mockClipboard(tester);
    await pump(tester, ['compare ', _alpha, ' with ', _beta]);
    await _chord(tester, LogicalKeyboardKey.keyA, meta: true);
    await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
    _select(tester, 16);
    await tester.pump();
    await _chord(tester, LogicalKeyboardKey.keyV, meta: true);
    await tester.pumpAndSettle();
    await expectGolden(tester, 'input_message/tokens-pasted');
  });
}
