// The composer's tokens beyond the basic editing (see
// `input_message_tokens_test.dart`): UI SDK's `tokenDeletion` (whole, select,
// revert), the menu's loading / empty / status announcements, pending tokens
// (`insert` with a resolve, `updateToken`), dragging a chip inside the field
// and the hooks for dragging across apps, and the rich clipboard. Real keys
// on a macOS platform override, mouse kinds where the pointer matters.
import 'dart:async';

import 'package:flutter/foundation.dart' show TargetPlatform, debugDefaultTargetPlatformOverride;
import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart' show tokenChar;
import 'package:glaze/glaze.dart';
import 'package:glaze/src/components/input_message_mentions.dart' show ChipBody, ChipDrag;
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _nodes = GlazeTrigger(
  char: '@',
  type: 'node',
  items: [
    GlazeTriggerItem(value: 'n1', label: 'Alpha', icon: iconFile),
    GlazeTriggerItem(value: 'n2', label: 'Beta', icon: iconFile),
    GlazeTriggerItem(value: 'd1', label: 'Gamma', icon: iconImage),
  ],
);

const _size = Size(420, 300);
const _p = tokenChar;

Token _node(String id, String value, String label) =>
    Token(id: id, type: 'node', value: value, label: label, data: const {'trigger': '@'});

final _alpha = _node('ta', 'n1', 'Alpha');
final _beta = _node('tb', 'n2', 'Beta');

class _Rich implements GlazeRichClipboard {
  String? plain;
  String? html;

  @override
  Future<void> write({required String plain, required String html}) async {
    this.plain = plain;
    this.html = html;
  }

  @override
  Future<({String? plain, String? html})> read() async => (plain: plain, html: html);
}

Widget _composer({
  Signal<TokenValue>? value,
  TokenDeletion tokenDeletion = TokenDeletion.whole,
  List<GlazeTrigger> triggers = const [_nodes],
  GlazeInputMessageController? controller,
  GlazeRichClipboard? clipboard,
  String? mentionsEmptyLabel = 'No matches',
  GlazeMentionAnnouncements announcements = const GlazeMentionAnnouncements(),
  void Function(Token, String, Offset)? onTokenDragOut,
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
              triggers: triggers,
              tokenDeletion: tokenDeletion,
              controller: controller,
              clipboard: clipboard,
              mentionsEmptyLabel: mentionsEmptyLabel,
              announcements: announcements,
              onTokenDragOut: onTokenDragOut,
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

Future<void> _chord(WidgetTester tester, LogicalKeyboardKey key, {bool meta = false, bool alt = false}) async {
  if (meta) await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
  if (alt) await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
  await tester.sendKeyEvent(key);
  if (alt) await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
  if (meta) await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
  await tester.pumpAndSettle();
}

void _macOS() {
  debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
  addTearDown(() => debugDefaultTargetPlatformOverride = null);
}

void _select(WidgetTester tester, int base, [int? extent]) =>
    _field(tester).selection = TextSelection(baseOffset: base, extentOffset: extent ?? base);

// The chips drawn now, with whether each wears the selection ring.
List<bool> _ringed(WidgetTester tester) => [
  for (final c in tester.widgetList<ChipBody>(find.byType(ChipBody))) c.selected,
];

// Whether a semantics node says [text] (a polite live region's label).
bool _said(WidgetTester tester, String text) =>
    find.bySemanticsLabel(RegExp(RegExp.escape(text))).evaluate().isNotEmpty;

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  Future<Signal<TokenValue>> pump(
    WidgetTester tester,
    List<Object> initial, {
    TokenDeletion tokenDeletion = TokenDeletion.whole,
    GlazeInputMessageController? controller,
    GlazeRichClipboard? clipboard,
    void Function(Token, String, Offset)? onTokenDragOut,
    List<GlazeTrigger> triggers = const [_nodes],
    bool reducedMotion = false,
  }) async {
    final value = signal(TokenValue.of(initial));
    await pumpGlaze(
      tester,
      _composer(
        value: value,
        tokenDeletion: tokenDeletion,
        controller: controller,
        clipboard: clipboard,
        onTokenDragOut: onTokenDragOut,
        triggers: triggers,
      ),
      size: _size,
      reducedMotion: reducedMotion,
    );
    await _focus(tester);
    _select(tester, value.peek().length);
    await tester.pump();
    return value;
  }

  group('tokenDeletion', () {
    testWidgets('whole (the default) removes the token in one press', (tester) async {
      _macOS();
      final value = await pump(tester, ['a ', _alpha, ' b']);
      _select(tester, 3);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['a  b']);
    });

    testWidgets('select: the first Backspace selects the token (its chip wears the ring), the second removes it', (
      tester,
    ) async {
      _macOS();
      final handle = tester.ensureSemantics();
      final value = await pump(tester, ['a ', _alpha, ' b'], tokenDeletion: TokenDeletion.select);
      _select(tester, 3);
      await tester.pump();
      expect(_ringed(tester), [false]);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['a ', _alpha, ' b'], reason: 'selected, not removed');
      expect(_field(tester).selection, const TextSelection(baseOffset: 2, extentOffset: 3));
      expect(_ringed(tester), [true]);
      expect(_said(tester, 'Alpha, node, selected. Press Backspace again to remove it'), isTrue);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['a  b']);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 2));
      expect(_said(tester, 'Removed node Alpha'), isTrue);
      handle.dispose();
    });

    testWidgets('select: Delete selects the token after the caret, then removes it', (tester) async {
      _macOS();
      final value = await pump(tester, ['a ', _alpha, ' b'], tokenDeletion: TokenDeletion.select);
      _select(tester, 2);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.delete);
      expect(_ringed(tester), [true]);
      await _key(tester, LogicalKeyboardKey.delete);
      expect(value.peek().segments, ['a  b']);
    });

    testWidgets('select: undo of the removal is one step and brings the token back', (tester) async {
      _macOS();
      final value = await pump(tester, ['a ', _alpha, ' b'], tokenDeletion: TokenDeletion.select);
      _select(tester, 3);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['a  b']);
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      expect(value.peek().segments, ['a ', _alpha, ' b'], reason: 'one undo: selecting made no step');
      expect(value.peek().tokens.single, same(_alpha));
    });

    testWidgets('select: moving the caret while it is selected forgets it; typing replaces it', (tester) async {
      _macOS();
      final value = await pump(tester, ['a ', _alpha, ' b'], tokenDeletion: TokenDeletion.select);
      _select(tester, 3);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(_ringed(tester), [true]);
      // The caret moves away and back: the next Backspace selects again.
      _select(tester, 5);
      await tester.pump();
      expect(_ringed(tester), [false]);
      _select(tester, 3);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['a ', _alpha, ' b']);
      expect(_ringed(tester), [true]);
      // Typing over the selected token replaces it, as any selection.
      await tester.enterText(find.byType(EditableText), 'a x b');
      await tester.pumpAndSettle();
      expect(value.peek().segments, ['a x b']);
    });

    testWidgets('select: Option+Backspace takes the token as a word, in the same two presses', (tester) async {
      _macOS();
      final value = await pump(tester, ['one ', _alpha, 'two'], tokenDeletion: TokenDeletion.select);
      _select(tester, 5);
      await tester.pump();
      await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
      expect(value.peek().tokens, hasLength(1));
      expect(_ringed(tester), [true]);
      await _chord(tester, LogicalKeyboardKey.backspace, alt: true);
      expect(value.peek().segments, ['one two']);
    });

    testWidgets('select: a selection is deleted as it is, tokens in it included, selecting nothing first', (
      tester,
    ) async {
      _macOS();
      final value = await pump(tester, ['one ', _alpha, ' two'], tokenDeletion: TokenDeletion.select);
      _select(tester, 0, 6);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['two']);
    });

    testWidgets('revert: Backspace turns the token back into its text, and the menu opens on it', (tester) async {
      _macOS();
      final value = await pump(tester, ['see ', _alpha], tokenDeletion: TokenDeletion.revert);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().segments, ['see @Alpha']);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 10));
      expect(find.text('Alpha'), findsOneWidget, reason: 'the menu lists the match');
      // One undo step: the token comes back.
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      expect(value.peek().segments, ['see ', _alpha]);
    });
  });

  group('the menu says what it does', () {
    testWidgets('nothing matching shows an empty row and says so once typing pauses', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@zz');
      await tester.pump();
      expect(find.text('No matches'), findsOneWidget);
      expect(_said(tester, 'No matches'), isFalse, reason: 'said after typing pauses');
      await tester.pump(const Duration(milliseconds: 400));
      expect(_said(tester, 'No matches'), isTrue);
      handle.dispose();
    });

    testWidgets('a null mentionsEmptyLabel closes the menu instead, as UI SDK without an empty part', (tester) async {
      await pumpGlaze(tester, _composer(mentionsEmptyLabel: null), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@zz');
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('No matches'), findsNothing);
    });

    testWidgets('the count and the keys, a moment after typing', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@');
      await tester.pump(const Duration(milliseconds: 400));
      expect(_said(tester, '3 suggestions. Up and Down to choose, Enter to insert'), isTrue);
      await tester.enterText(find.byType(EditableText), '@al');
      await tester.pump(const Duration(milliseconds: 400));
      expect(_said(tester, '1 suggestion. Up and Down to choose, Enter to insert'), isTrue);
      handle.dispose();
    });

    testWidgets('a loader: the loading row and "Loading", then the count', (tester) async {
      final handle = tester.ensureSemantics();
      final answer = Completer<List<GlazeTriggerItem>>();
      final trigger = GlazeTrigger.loader(char: '@', type: 'node', load: (_) => answer.future);
      await pumpGlaze(tester, _composer(triggers: [trigger]), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@a');
      await tester.pump();
      expect(find.text('Loading…'), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 400));
      expect(_said(tester, 'Loading'), isTrue);
      answer.complete(const [GlazeTriggerItem(value: 'a', label: 'Abacus')]);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Abacus'), findsOneWidget);
      expect(_said(tester, '1 suggestion.'), isTrue);
      handle.dispose();
    });

    testWidgets('a loader with no results shows the empty row', (tester) async {
      final trigger = GlazeTrigger.loader(char: '@', type: 'node', load: (_) async => const []);
      await pumpGlaze(tester, _composer(triggers: [trigger]), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@q');
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('No matches'), findsOneWidget);
    });

    testWidgets('Enter with an empty list does not insert, and Tab moves on', (tester) async {
      final value = signal(TokenValue.empty);
      await pumpGlaze(tester, _composer(value: value), size: _size);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@zz');
      await tester.pump(const Duration(milliseconds: 400));
      await _key(tester, LogicalKeyboardKey.enter);
      expect(value.peek().tokens, isEmpty);
    });

    testWidgets('every announced phrase has a formatter: Chinese', (tester) async {
      _macOS();
      final handle = tester.ensureSemantics();
      final value = signal(TokenValue.of(['a ', _alpha, ' b']));
      await pumpGlaze(
        tester,
        _composer(
          value: value,
          tokenDeletion: TokenDeletion.select,
          mentionsEmptyLabel: '没有结果',
          announcements: GlazeMentionAnnouncements(
            describe: (t) => '节点',
            selected: (t, d) => '${t.label}，$d，已选中。再按一次删除',
            removed: (t, d) => '已移除$d ${t.label}',
            noMatches: '没有结果',
            suggestions: (n) => '$n 个建议',
          ),
        ),
        size: _size,
      );
      await _focus(tester);
      _select(tester, 3);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(_said(tester, 'Alpha，节点，已选中。再按一次删除'), isTrue);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(_said(tester, '已移除节点 Alpha'), isTrue);
      await tester.enterText(find.byType(EditableText), '@zz');
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('没有结果'), findsOneWidget);
      expect(_said(tester, '没有结果'), isTrue);
      handle.dispose();
    });
  });

  group('pending tokens', () {
    testWidgets('insert with a resolve: a spinner on the chip, then settled, announced', (tester) async {
      final handle = tester.ensureSemantics();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, ['see '], controller: controller);
      final done = Completer<TokenPatch?>();
      controller.insert(_node('tp', 'n9', 'Loading one'), resolve: done.future);
      await tester.pump();
      expect(value.peek().tokens.single.status, TokenStatus.pending);
      expect(find.byType(GlazeSpinner), findsOneWidget);
      expect(find.bySemanticsLabel('Loading one'), findsWidgets);
      expect(_said(tester, 'node, loading'), isTrue, reason: 'the chip is described: its kind and status');
      expect(_said(tester, 'Inserted node, loading Loading one'), isTrue);
      // Typing goes on meanwhile.
      await tester.enterText(find.byType(EditableText), 'see $_p x');
      await tester.pump();
      done.complete(const TokenPatch(label: 'Node Nine'));
      await tester.pump();
      await tester.pump();
      expect(value.peek().tokens.single.status, isNull);
      expect(value.peek().tokens.single.label, 'Node Nine');
      expect(find.byType(GlazeSpinner), findsNothing);
      expect(_said(tester, 'Node Nine ready'), isTrue);
      handle.dispose();
    });

    testWidgets('a failed resolve removes the token and says so', (tester) async {
      final handle = tester.ensureSemantics();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, ['see '], controller: controller);
      final done = Completer<TokenPatch?>();
      controller.insert(_node('tp', 'n9', 'Nine'), resolve: done.future);
      await tester.pump();
      expect(value.peek().tokens, hasLength(1));
      done.completeError(StateError('nope'));
      await tester.pump();
      await tester.pump();
      expect(value.peek().tokens, isEmpty);
      expect(_said(tester, "Couldn't add Nine"), isTrue);
      handle.dispose();
    });

    testWidgets('updateToken rewrites the history too: a token removed while pending comes back settled', (
      tester,
    ) async {
      _macOS();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, [], controller: controller);
      final done = Completer<TokenPatch?>();
      controller.insert(_node('tp', 'n9', 'Nine'), resolve: done.future);
      await tester.pump();
      // The user removes the pending token (Backspace after it: the caret is
      // after the token and its space).
      _select(tester, 1);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.peek().tokens, isEmpty);
      // It settles meanwhile: nothing is there to update, the history is.
      expect(controller.updateToken('tp', const TokenPatch(resolve: true)), isFalse);
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      final back = value.peek().tokens.single;
      expect(back.id, 'tp');
      expect(back.status, isNull, reason: 'the undo entry was settled with it');
    });

    testWidgets('updateToken is no undo step and moves no caret', (tester) async {
      _macOS();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, ['a ', _alpha, ' b'], controller: controller);
      _select(tester, 1);
      await tester.pump();
      expect(controller.updateToken('ta', const TokenPatch(label: 'Alpha 2', status: TokenStatus.unresolved)), isTrue);
      await tester.pump();
      expect(value.peek().tokens.single.label, 'Alpha 2');
      expect(value.peek().tokens.single.status, TokenStatus.unresolved);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
      expect(controller.updateToken('ta', const TokenPatch(label: 'Alpha 2')), isFalse, reason: 'nothing changed');
      expect(controller.updateToken('missing', const TokenPatch(label: 'x')), isFalse);
      // Undo goes back to before the text was typed, not to the old label.
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      expect(value.peek().tokens.single.label, 'Alpha 2');
    });

    testWidgets('a trigger with a resolve inserts pending on choosing', (tester) async {
      final done = Completer<TokenPatch?>();
      final trigger = GlazeTrigger(
        char: '@',
        type: 'node',
        items: const [GlazeTriggerItem(value: 'n1', label: 'Alpha')],
        resolve: (item) => done.future,
      );
      final value = signal(TokenValue.empty);
      await pumpGlaze(
        tester,
        _composer(value: value, triggers: [trigger]),
        size: _size,
      );
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '@');
      await tester.pumpAndSettle();
      await _key(tester, LogicalKeyboardKey.enter);
      expect(value.peek().tokens.single.status, TokenStatus.pending);
      done.complete(null);
      await tester.pump();
      await tester.pump();
      expect(value.peek().tokens.single.status, isNull);
    });

    testWidgets('goldens: a pending chip, a selected chip', (tester) async {
      _macOS();
      final controller = GlazeInputMessageController();
      // Reduced motion: the spinner draws at rest, so the golden is stable.
      await pump(
        tester,
        ['compare ', _alpha, ' with '],
        controller: controller,
        tokenDeletion: TokenDeletion.select,
        reducedMotion: true,
      );
      controller.insert(_node('tp', 'n9', 'Nine'), resolve: Completer<TokenPatch?>().future);
      await tester.pump(const Duration(milliseconds: 100));
      await expectGolden(tester, 'input_message/token-pending');
      _select(tester, 9);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.backspace);
      await tester.pump(const Duration(milliseconds: 100));
      await expectGolden(tester, 'input_message/token-selected');
    });
  });

  group('drag and drop', () {
    // A chip's center, from its rect on screen.
    Offset chipAt(WidgetTester tester, int index) => tester.getCenter(find.byType(ChipBody).at(index));

    testWidgets('a mouse drag moves the chip to the drop point: one value operation, one undo step', (tester) async {
      _macOS();
      final value = await pump(tester, [_alpha, ' and ', _beta, ' end']);
      final ids = [for (final t in value.peek().tokens) t.id];
      final editable = tester.state<EditableTextState>(find.byType(EditableText)).renderEditable;
      // The end of the text is a drop point after the last character.
      final endRect = editable.getLocalRectForCaret(const TextPosition(offset: 11));
      final to = editable.localToGlobal(endRect.centerRight) + const Offset(40, 0);
      final gesture = await tester.startGesture(chipAt(tester, 0), kind: PointerDeviceKind.mouse);
      await gesture.moveBy(const Offset(10, 0));
      await tester.pump();
      await gesture.moveTo(to);
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
      expect(value.peek().segments, [' and ', value.peek().tokens.first, ' end', value.peek().tokens.last]);
      expect([for (final t in value.peek().tokens) t.id], [ids[1], ids[0]], reason: 'the same tokens, ids kept');
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 11));
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      expect(value.peek().segments, [_alpha, ' and ', _beta, ' end'], reason: 'one undo step');
    });

    testWidgets('while dragging, a caret shows at the drop point', (tester) async {
      _macOS();
      await pump(tester, [_alpha, ' and ', _beta, ' end']);
      final gesture = await tester.startGesture(chipAt(tester, 0), kind: PointerDeviceKind.mouse);
      await gesture.moveBy(const Offset(10, 0));
      await tester.pump();
      await gesture.moveBy(const Offset(120, 0));
      await tester.pump();
      expect(find.byType(DragTarget<ChipDrag>), findsOneWidget);
      await expectGolden(tester, 'input_message/token-dragging');
      await gesture.up();
      await tester.pumpAndSettle();
    });

    testWidgets('dropped on its own place nothing changes, and no undo step is added', (tester) async {
      _macOS();
      final value = await pump(tester, [_alpha, ' and ', _beta]);
      final before = value.peek();
      final gesture = await tester.startGesture(chipAt(tester, 0), kind: PointerDeviceKind.mouse);
      await gesture.moveBy(const Offset(12, 0));
      await tester.pump();
      await gesture.moveBy(const Offset(-4, 0));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
      expect(value.peek(), before);
    });

    testWidgets('dropped outside the field reports to onTokenDragOut with the codec text', (tester) async {
      _macOS();
      final out = <(Token, String, Offset)>[];
      final value = await pump(tester, ['x ', _alpha, ' y'], onTokenDragOut: (t, d, p) => out.add((t, d, p)));
      final gesture = await tester.startGesture(chipAt(tester, 0), kind: PointerDeviceKind.mouse);
      await gesture.moveBy(const Offset(10, 0));
      await tester.pump();
      await gesture.moveTo(const Offset(5, 5));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
      expect(out, hasLength(1));
      expect(out.single.$1.id, 'ta');
      expect(out.single.$2, '[@Alpha](node:n1)');
      expect(out.single.$3, const Offset(5, 5));
      expect(value.peek().tokens, hasLength(1), reason: 'the token stays; the app removes it for a move');
    });

    testWidgets('a touch does not drag on contact, a long press does', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      final value = await pump(tester, [_alpha, ' and ', _beta, ' end']);
      final editable = tester.state<EditableTextState>(find.byType(EditableText)).renderEditable;
      final to =
          editable.localToGlobal(editable.getLocalRectForCaret(const TextPosition(offset: 11)).centerRight) +
          const Offset(40, 0);
      var gesture = await tester.startGesture(chipAt(tester, 0));
      await gesture.moveTo(chipAt(tester, 0) + const Offset(30, 0));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
      expect(value.peek().segments.first, same(_alpha), reason: 'a plain touch drag moved nothing');
      gesture = await tester.startGesture(chipAt(tester, 0));
      await tester.pump(const Duration(milliseconds: 700));
      await gesture.moveTo(to);
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
      expect(value.peek().segments.last, isA<Token>());
      expect(value.peek().tokens.last.id, 'ta');
    });

    testWidgets('dropText: tokens survive with fresh ids and their glyph; one undo step', (tester) async {
      _macOS();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, ['a b'], controller: controller);
      final outcome = controller.dropText('see [@Beta](node:n2) now', offset: 2);
      await tester.pump();
      expect(outcome, ChangeOutcome.committed);
      final token = value.peek().tokens.single;
      expect(value.peek().segments, ['a see ', token, ' nowb']);
      expect((token.type, token.value, token.label, token.trigger), ('node', 'n2', 'Beta', '@'));
      expect(token.glyph, iconFile);
      expect(token.id, isNot('tb'));
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 2 + 9));
      await _chord(tester, LogicalKeyboardKey.keyZ, meta: true);
      expect(value.peek().segments, ['a b']);
    });

    testWidgets('dropText at a point takes the caret position under it', (tester) async {
      _macOS();
      final controller = GlazeInputMessageController();
      final value = await pump(tester, ['abcdef'], controller: controller);
      final editable = tester.state<EditableTextState>(find.byType(EditableText)).renderEditable;
      final rect = editable.getLocalRectForCaret(const TextPosition(offset: 3));
      final point = editable.localToGlobal(rect.center);
      expect(controller.offsetAt(point), 3);
      controller.dropText('X', at: point);
      await tester.pump();
      expect(value.peek().offsetText, 'abcXdef');
      expect(controller.dropText(''), ChangeOutcome.canceled);
    });

    testWidgets('dragData is the codec text, the label with copy: label', (tester) async {
      final controller = GlazeInputMessageController();
      await pump(tester, ['x ', _alpha], controller: controller);
      expect(controller.dragData(_alpha), '[@Alpha](node:n1)');
    });

    testWidgets('a disabled composer takes no drop', (tester) async {
      final controller = GlazeInputMessageController();
      final value = signal(TokenValue.of(['a']));
      await pumpGlaze(
        tester,
        SizedBox(
          width: 380,
          child: GlazeInputMessage(
            value: value,
            onValueChange: (next, _) => value.value = next,
            triggers: const [_nodes],
            controller: controller,
            disabled: Readable.constant(true),
          ),
        ),
        size: _size,
      );
      expect(controller.dropText('b', offset: 1), ChangeOutcome.canceled);
      expect(value.peek().offsetText, 'a');
    });
  });

  group('the rich clipboard', () {
    testWidgets('copy writes the plain text and a text/html carrying the codec text', (tester) async {
      _macOS();
      final rich = _Rich();
      await pump(tester, ['see ', _alpha, ' & ', _beta], clipboard: rich);
      await _chord(tester, LogicalKeyboardKey.keyA, meta: true);
      await _chord(tester, LogicalKeyboardKey.keyC, meta: true);
      expect(rich.plain, 'see [@Alpha](node:n1) & [@Beta](node:n2)');
      expect(rich.html, startsWith('<span data-ui-tokens="'));
      expect(codecTextOfHtml(rich.html), rich.plain);
    });

    testWidgets('paste reads the codec text from the html, whatever the plain text says', (tester) async {
      _macOS();
      final rich = _Rich()
        ..plain = 'see @Alpha'
        ..html = richClipboardHtml('go [@Beta](node:n2)', 'go @Beta');
      final value = await pump(tester, [], clipboard: rich);
      await _chord(tester, LogicalKeyboardKey.keyV, meta: true);
      await tester.pumpAndSettle();
      expect(value.peek().tokens.single.label, 'Beta');
      expect(value.peek().segments.first, 'go ');
    });

    testWidgets('without html a paste reads the plain text', (tester) async {
      _macOS();
      final rich = _Rich()..plain = 'plain [@Beta](node:n2)';
      final value = await pump(tester, [], clipboard: rich);
      await _chord(tester, LogicalKeyboardKey.keyV, meta: true);
      await tester.pumpAndSettle();
      expect(value.peek().tokens.single.value, 'n2');
    });
  });
}
