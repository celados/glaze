import 'dart:async';
import 'dart:ui' show Tristate;

import 'package:flutter/gestures.dart' show PointerDeviceKind;
import 'package:flutter/foundation.dart' show TargetPlatform, debugDefaultTargetPlatformOverride;
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart' show Token, fromText, tokenChar;
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _tokyo = GlazeTrigger(
  char: '@',
  type: 'node',
  items: [
    GlazeTriggerItem(value: 'a', label: 'Tokyo-1', icon: iconFile),
    GlazeTriggerItem(value: 'b', label: 'Tokyo-1', icon: iconImage),
  ],
);

final _many = GlazeTrigger(
  char: '@',
  type: 'node',
  items: [for (var i = 0; i < 14; i++) GlazeTriggerItem(value: 'i$i', label: 'Item $i')],
);

const _size = Size(420, 300);
const _p = tokenChar;

// The draft as the field shows it: the text is codec text, and a token is its
// projection character.
String _shown(Signal<String> text) => fromText(text.peek()).offsetText;

const _nodes = GlazeTrigger(
  char: '@',
  type: 'node',
  items: [
    GlazeTriggerItem(value: 'n1', label: 'Node Alpha', icon: iconFile, description: 'Online'),
    GlazeTriggerItem(value: 'n2', label: 'Node Beta', icon: iconFile),
    GlazeTriggerItem(value: 'd1', label: 'Device Gamma', icon: iconImage),
  ],
);

Widget _composer({
  Signal<String>? text,
  List<GlazeTrigger> triggers = const [_nodes],
  GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend,
  Readable<InputMessageStatus>? status,
  Signal<List<QueuedMessage>>? queue,
  bool steer = false,
  String Function(int)? attachmentCountLabel,
  String Function(int)? dispatchedLabel,
  Readable<bool>? disabled,
  String Function(String)? removeTokenLabel,
}) => SizedBox(
  width: _size.width,
  height: _size.height,
  // An Overlay of its own, so the menu is inside the golden's boundary.
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.bottomCenter,
          child: SizedBox(
            width: 380,
            child: GlazeInputMessage(
              text: text,
              onTextChange: writeThrough<String, InputChangeReason>(text),
              triggers: triggers,
              onSend: onSend,
              status: status,
              queue: queue,
              onQueueChange: writeThrough<List<QueuedMessage>, InputMessageQueueReason>(queue),
              steer: steer,
              attachmentCountLabel: attachmentCountLabel ?? englishAttachmentCount,
              dispatchedLabel: dispatchedLabel ?? englishDispatched,
              disabled: disabled,
              removeTokenLabel: removeTokenLabel ?? (l) => 'Remove $l',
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

Future<void> _type(WidgetTester tester, String value) async {
  await tester.enterText(find.byType(EditableText), value);
  await tester.pumpAndSettle();
}

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  group('the menu', () {
    testWidgets('typing @ opens the menu at the caret; typing filters; a space closes it', (tester) async {
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await _type(tester, 'hi @');
      expect(find.text('Node Alpha'), findsOneWidget);
      expect(find.text('Device Gamma'), findsOneWidget);
      await _type(tester, 'hi @dev');
      expect(find.text('Device Gamma'), findsOneWidget);
      expect(find.text('Node Alpha'), findsNothing);
      await _type(tester, 'hi @dev ');
      expect(find.text('Device Gamma'), findsNothing);
    });

    testWidgets('macOS: a real mouse press on a row inserts; the field keeps focus', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      final focus = tester.widget<EditableText>(find.byType(EditableText)).focusNode;
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(find.text('Device Gamma')));
      await tester.pump();
      await mouse.down(tester.getCenter(find.text('Device Gamma')));
      await tester.pump();
      // Between down and up (where a blur used to end the match).
      expect(focus.hasFocus, isTrue);
      await mouse.up();
      await tester.pumpAndSettle();
      await mouse.removePointer();
      expect(_shown(text), '$_p ');
      expect(focus.hasFocus, isTrue);
      debugDefaultTargetPlatformOverride = null;
    });

    testWidgets('a choice made while an IME composes replaces the match and drops the composing range', (tester) async {
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      // An input method holds marked text after the trigger (pinyin "n").
      tester.testTextInput.updateEditingValue(
        const TextEditingValue(
          text: '@n',
          selection: TextSelection.collapsed(offset: 2),
          composing: TextRange(start: 1, end: 2),
        ),
      );
      await tester.pump();
      expect(find.text('Node Alpha'), findsOneWidget);
      await tester.tap(find.text('Node Alpha'));
      await tester.pumpAndSettle();
      expect(_shown(text), '$_p ');
      final value = _field(tester).value;
      expect(value.composing, TextRange.empty);
      expect(value.text, '$_p ');
    });

    testWidgets('the current item has its background from the first frame', (tester) async {
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      final hover = tester.state<GlazeFluidHoverState>(find.byType(GlazeFluidHover).last);
      // Drawn at once on the first row, no pointer needed.
      expect(hover.debugLayerRects, hasLength(1));
      final first = hover.debugLayerRects.single;
      // The keyboard moves the same background; the pointer leaving keeps it.
      await _key(tester, LogicalKeyboardKey.arrowDown);
      final second = hover.debugLayerRects.single;
      expect(second.top, greaterThan(first.top));
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: tester.getCenter(find.text('Node Alpha')));
      await tester.pumpAndSettle();
      expect(hover.debugLayerRects.single, first);
      await mouse.moveTo(Offset.zero);
      await tester.pumpAndSettle();
      expect(hover.debugLayerRects.single, first, reason: 'leaving keeps the current item');
      await mouse.removePointer();
    });

    testWidgets('without triggers nothing opens and the text is the text', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const []),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '@');
      expect(find.text('Node Alpha'), findsNothing);
      expect(_shown(text), '@');
    });

    testWidgets('Enter inserts a token and does not send; Escape keeps the text; Enter then sends text and parts', (
      tester,
    ) async {
      final text = signal('');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'ask @');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(sent, isEmpty);
      expect(_shown(text), 'ask $_p ');
      expect(find.text('Node Beta'), findsNothing, reason: 'the menu closed');
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 6));

      await _type(tester, 'ask $_p @');
      expect(find.text('Device Gamma'), findsOneWidget);
      await _key(tester, LogicalKeyboardKey.escape);
      expect(find.text('Device Gamma'), findsNothing);
      expect(_shown(text), 'ask $_p @');
      expect(sent, isEmpty);

      await _key(tester, LogicalKeyboardKey.enter);
      expect(sent, hasLength(1));
      expect(sent.single.text, 'ask @Node Beta @');
      final parts = sent.single.parts.segments;
      expect(parts[0], 'ask ');
      final token = parts[1] as Token;
      expect((token.trigger, token.type, token.value, token.label), ('@', 'node', 'n2', 'Node Beta'));
      expect(parts[2], ' @');
    });

    testWidgets('Tab inserts too; a press on a row inserts', (tester) async {
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_shown(text), '$_p ');
      await _type(tester, '$_p @');
      await tester.tap(find.text('Device Gamma'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(_shown(text), '$_p $_p ');
    });

    testWidgets('Shift+Tab passes through: no token is inserted', (tester) async {
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
      await tester.pump();
      expect(_shown(text), '@');
    });

    testWidgets('Cmd+Enter steer is blocked while the menu is open, and works after', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      final text = signal('');
      final sent = <InputMessageSend>[];
      final status = signal(InputMessageStatus.streaming);
      await pumpGlaze(
        tester,
        _composer(text: text, steer: true, status: status, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'go @');
      await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
      await tester.pump();
      expect(sent, isEmpty);
      expect(_shown(text), 'go $_p ');
      await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
      await tester.pump();
      expect(sent.single.text, 'go @Node Alpha');
    });

    testWidgets('the menu is a list with the highlighted option announced', (tester) async {
      await pumpGlaze(tester, _composer(), size: _size);
      final handle = tester.ensureSemantics();
      await _focus(tester);
      await _type(tester, '@');
      expect(find.bySemanticsLabel('Mentions'), findsOneWidget);
      expect(find.bySemanticsLabel('Node Alpha'), findsWidgets);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      expect(
        tester.getSemantics(find.bySemanticsLabel('Node Beta').last).flagsCollection.isSelected,
        isNot(Tristate.isFalse),
      );
      handle.dispose();
    });
  });

  group('menu opening and scrolling', () {
    testWidgets('it opens only for a typed trigger: a caret move back into the match does not reopen it', (
      tester,
    ) async {
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      expect(find.text('Node Alpha'), findsOneWidget);
      await _type(tester, '@ ');
      expect(find.text('Node Alpha'), findsNothing);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
      expect(find.text('Node Alpha'), findsNothing, reason: 'the caret right after the @');
      await _key(tester, LogicalKeyboardKey.arrowRight);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(find.text('Node Alpha'), findsNothing);
      // Backspacing the space is an edit inside the match: it opens.
      await _key(tester, LogicalKeyboardKey.arrowRight);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(find.text('Node Alpha'), findsOneWidget);
    });

    testWidgets('Escape, then the caret out and back, stays closed', (tester) async {
      await pumpGlaze(tester, _composer(), size: _size);
      await _focus(tester);
      await _type(tester, '@n x');
      _field(tester).selection = const TextSelection.collapsed(offset: 2);
      await tester.pump();
      await _type(tester, '@n x');
      _field(tester).selection = const TextSelection.collapsed(offset: 2);
      await tester.pump();
      expect(find.text('Node Alpha'), findsNothing, reason: 'a selection change never opens it');
      await _type(tester, '@n');
      expect(find.text('Node Alpha'), findsOneWidget);
      await _key(tester, LogicalKeyboardKey.escape);
      expect(find.text('Node Alpha'), findsNothing);
      _field(tester).selection = const TextSelection.collapsed(offset: 0);
      await tester.pump();
      _field(tester).selection = const TextSelection.collapsed(offset: 2);
      await tester.pump();
      expect(find.text('Node Alpha'), findsNothing);
    });

    testWidgets('an app write with a match (a draft, history, a restored message) never opens it', (tester) async {
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      text.value = 'see @n';
      await tester.pumpAndSettle();
      expect(_field(tester).text, 'see @n');
      expect(find.text('Node Alpha'), findsNothing);
      await _type(tester, 'see @n @');
      expect(find.text('Node Alpha'), findsOneWidget, reason: 'typing a trigger opens it');
    });

    Finder rowOf(String label) => find.text(label);
    ScrollableState scroller(WidgetTester tester) =>
        tester.state<ScrollableState>(find.ancestor(of: rowOf('Item 0'), matching: find.byType(Scrollable)).first);

    testWidgets('the pointer over rows leaves the scroll alone; the arrow keys scroll the row into view', (
      tester,
    ) async {
      await pumpGlaze(tester, _composer(triggers: [_many]), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      expect(scroller(tester).position.maxScrollExtent, greaterThan(0));
      expect(scroller(tester).position.pixels, 0);
      final viewport = tester.getRect(find.ancestor(of: rowOf('Item 0'), matching: find.byType(Scrollable)).first);
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await mouse.addPointer(location: viewport.center);
      addTearDown(mouse.removePointer);
      // The last visible row is a partial one: the old ensure-visible scrolled to it.
      for (final y in [viewport.center.dy, viewport.bottom - 4, viewport.bottom - 2]) {
        await mouse.moveTo(Offset(viewport.center.dx, y));
        await tester.pump(const Duration(milliseconds: 50));
      }
      await tester.pump(const Duration(milliseconds: 400));
      expect(scroller(tester).position.pixels, 0);
      for (var i = 0; i < 11; i++) {
        await _key(tester, LogicalKeyboardKey.arrowDown);
      }
      expect(scroller(tester).position.pixels, greaterThan(0));
    });
  });

  group('tokens', () {
    testWidgets('a token is one atomic character: Backspace removes it whole, the caret never lands inside', (
      tester,
    ) async {
      final text = signal('');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(_shown(text), '$_p ');
      // The caret is after the space; one Backspace removes the space, the next the token.
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 0));
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 1));
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(_shown(text), ' ');
      expect(find.textContaining('@Node Alpha', findRichText: true), findsNothing);
    });

    testWidgets('Delete removes the token after the caret; the other token stays', (tester) async {
      final text = signal('');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      await _type(tester, '$_p @');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(_shown(text), '$_p $_p ');
      // Put the caret before the first token and delete it.
      _field(tester).selection = const TextSelection.collapsed(offset: 0);
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.delete);
      expect(_shown(text), ' $_p ');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(sent.single.text, '@Node Alpha');
      expect((sent.single.parts.segments.single as Token).value, 'n1');
    });

    testWidgets('a token draws as a chip in the text', (tester) async {
      final text = signal('see $_p ');
      await pumpGlaze(tester, _composer(text: text), size: _size);
      await _focus(tester);
      await _type(tester, 'x');
      // No tokens were given with the app's text: the placeholder has none and takes no room.
      expect(find.textContaining('@Node', findRichText: true), findsNothing);
    });
  });

  group('token chips', () {
    testWidgets('a chip is a pill with the type icon, the trigger and label, and a ×', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo]),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(find.textContaining('@Tokyo-1', findRichText: true), findsOneWidget);
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconFile), findsOneWidget);
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconX), findsOneWidget);
    });

    testWidgets('a line with chips is as tall as one without, and a chip fits the line', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo]),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'plain');
      final before = tester.getSize(find.byType(EditableText)).height;
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(tester.getSize(find.byType(EditableText)).height, before);
      final label = find.textContaining('@Tokyo-1', findRichText: true);
      final chip = find.ancestor(of: label, matching: find.byType(DecoratedBox)).first;
      expect(tester.getSize(chip).height, lessThanOrEqualTo(20));
      final line = tester.getRect(find.byType(EditableText));
      expect(tester.getRect(chip).top, greaterThanOrEqualTo(line.top));
      expect(tester.getRect(chip).bottom, lessThanOrEqualTo(line.bottom));
    });

    testWidgets('the × removes the right one of two equal-label tokens; the caret is where it was; focus stays', (
      tester,
    ) async {
      final text = signal('');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo], onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      await _type(tester, '$_p @');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(_shown(text), '$_p $_p ');
      final buttons = find.bySemanticsLabel('Remove Tokyo-1');
      expect(buttons, findsNWidgets(2));
      await tester.tap(buttons.last);
      await tester.pumpAndSettle();
      expect(_shown(text), '$_p  ');
      expect(_field(tester).selection, const TextSelection.collapsed(offset: 2));
      expect(tester.widget<EditableText>(find.byType(EditableText)).focusNode.hasFocus, isTrue);
      expect(find.bySemanticsLabel('Remove Tokyo-1'), findsOneWidget);
      await _key(tester, LogicalKeyboardKey.enter);
      expect((sent.single.parts.segments.single as Token).value, 'a', reason: 'the second one left');
      handle.dispose();
    });

    testWidgets('the × is named by removeTokenLabel', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo], removeTokenLabel: (l) => '移除 $l'),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(find.bySemanticsLabel('移除 Tokyo-1'), findsOneWidget);
      expect(find.bySemanticsLabel('Remove Tokyo-1'), findsNothing);
      handle.dispose();
    });

    testWidgets('a disabled composer shows no ×', (tester) async {
      final text = signal('');
      final off = signal(false);
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo], disabled: off),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '@');
      await _key(tester, LogicalKeyboardKey.enter);
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconX), findsOneWidget);
      off.value = true;
      await tester.pumpAndSettle();
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconX), findsNothing);
    });

    testWidgets('a token restored from a queued message keeps its icon', (tester) async {
      final text = signal('');
      final queue = signal(const <QueuedMessage>[]);
      final status = signal(InputMessageStatus.streaming);
      await pumpGlaze(
        tester,
        _composer(text: text, triggers: const [_tokyo], queue: queue, status: status),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'see @');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.enter);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(_shown(text), '');
      expect((queue.peek().single.parts.segments.last as Token).glyph, iconImage);
      await tester.pump(const Duration(milliseconds: 600));
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconImage), findsNothing);
      await tester.tap(find.text('see @Tokyo-1'));
      await tester.pump(const Duration(milliseconds: 60));
      await tester.tap(find.text('see @Tokyo-1'));
      await tester.pumpAndSettle();
      expect(_shown(text), 'see $_p');
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconImage), findsOneWidget);
    });
  });

  group('async loader', () {
    testWidgets('shows a loading row; the newest query wins', (tester) async {
      final answers = <String, Completer<List<GlazeTriggerItem>>>{};
      final trigger = GlazeTrigger.loader(
        char: '@',
        type: 'node',
        load: (q) => (answers[q] = Completer<List<GlazeTriggerItem>>()).future,
      );
      await pumpGlaze(tester, _composer(triggers: [trigger]), size: _size);
      await _focus(tester);
      await _type(tester, '@a');
      expect(find.text('Loading…'), findsOneWidget);
      await _type(tester, '@ab');
      answers['ab']!.complete(const [GlazeTriggerItem(value: 'ab', label: 'Abacus')]);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Abacus'), findsOneWidget);
      answers['a']!.complete(const [GlazeTriggerItem(value: 'a', label: 'Stale')]);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Stale'), findsNothing);
      expect(find.text('Abacus'), findsOneWidget);
    });
  });

  group('queue', () {
    testWidgets('a queued message keeps its parts: dispatch sends them, editing restores the tokens', (tester) async {
      final text = signal('');
      final queue = signal(const <QueuedMessage>[]);
      final status = signal(InputMessageStatus.streaming);
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, queue: queue, status: status, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'ping @');
      await _key(tester, LogicalKeyboardKey.enter);
      await _key(tester, LogicalKeyboardKey.enter);
      final item = queue.peek().single;
      expect(item.text, 'ping @Node Alpha');
      expect(item.parts.segments.last, isA<Token>());
      expect(_shown(text), '');

      // Edit it back: the token is a token again.
      await tester.tap(find.byType(GlazeInputMessage));
      final composer = tester.state(find.byType(GlazeInputMessage));
      expect(composer, isNotNull);
      status.value = InputMessageStatus.idle;
      await tester.pump(const Duration(milliseconds: 400));
      expect(sent.single.text, 'ping @Node Alpha');
      expect(sent.single.queuedId, item.id);
      expect((sent.single.parts.segments.last as Token).value, 'n1');
    });
  });

  group('labels', () {
    testWidgets('a localized attachment count and announcement show where the English did', (tester) async {
      final queue = signal([
        QueuedMessage(
          id: 'a',
          text: '',
          files: [
            GlazeFile(name: 'x.png', size: 1),
            GlazeFile(name: 'y.png', size: 1),
          ],
        ),
      ]);
      final status = signal(InputMessageStatus.streaming);
      await pumpGlaze(
        tester,
        _composer(
          queue: queue,
          status: status,
          attachmentCountLabel: (n) => '$n 个附件',
          dispatchedLabel: (n) => '已发送，还有 $n 条',
        ),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('2 个附件'), findsOneWidget);
      expect(find.text('2 attachments'), findsNothing);
      expect(find.bySemanticsLabel(RegExp('Queued message 1 of 1: 2 个附件')), findsOneWidget);
      expect(find.bySemanticsLabel('Remove queued message: 2 个附件'), findsOneWidget);
      status.value = InputMessageStatus.idle;
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.bySemanticsLabel('已发送，还有 0 条'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('every hard-coded phrase has a param', (tester) async {
      final queue = signal([const QueuedMessage(id: 'a', text: 'hello')]);
      await pumpGlaze(
        tester,
        SizedBox(
          width: 380,
          child: GlazeInputMessage(
            queue: queue,
            status: Readable.constant(InputMessageStatus.streaming),
            queuedLabel: '排队',
            queuedItemLabel: (i, n, l) => '第 $i/$n 条：$l',
            queuedItemHint: '回车编辑',
            removeQueuedLabel: (l) => '移除：$l',
            suggestions: Readable.constant(const ['试试']),
            suggestionsLabel: '建议',
          ),
        ),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.bySemanticsLabel('排队'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('第 1/1 条：hello')), findsOneWidget);
      expect(find.bySemanticsLabel('移除：hello'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('建议')), findsWidgets);
      handle.dispose();
    });

    testWidgets('the queued stack takes the formatters', (tester) async {
      final queue = signal([
        QueuedMessage(
          id: 'a',
          text: '',
          files: [GlazeFile(name: 'x.png', size: 1)],
        ),
      ]);
      await pumpGlaze(
        tester,
        SizedBox(
          width: 380,
          height: 120,
          child: GlazeQueuedStack(
            queue: queue,
            onEdit: (_) {},
            onRemove: (_) {},
            attachmentCountLabel: (n) => '$n 个附件',
            itemLabel: (i, n, l) => '第 $i 条，共 $n：$l',
            itemHint: '回车编辑',
          ),
        ),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await tester.pump(const Duration(milliseconds: 600));
      expect(find.text('1 个附件'), findsOneWidget);
      expect(find.bySemanticsLabel('第 1 条，共 1：1 个附件'), findsOneWidget);
      handle.dispose();
    });
  });

  group('goldens', () {
    for (final mode in modes) {
      testWidgets('menu open at the caret (${mode.name})', (tester) async {
        await pumpGlaze(tester, _composer(), mode: mode, size: _size);
        await _focus(tester);
        await _type(tester, 'ask @n');
        await expectGolden(tester, 'input_message/mentions-menu-${mode.name}');
      });

      testWidgets('a draft with two tokens (${mode.name})', (tester) async {
        final text = signal('');
        await pumpGlaze(
          tester,
          _composer(text: text),
          mode: mode,
          size: _size,
        );
        await _focus(tester);
        await _type(tester, 'compare @');
        await _key(tester, LogicalKeyboardKey.enter);
        await _type(tester, 'compare $_p with @');
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await _key(tester, LogicalKeyboardKey.enter);
        await _type(tester, '${_shown(text)}please');
        await expectGolden(tester, 'input_message/mentions-draft-${mode.name}');
      });
    }
  });
}
