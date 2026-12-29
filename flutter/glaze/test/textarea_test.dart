import 'dart:ui' show SemanticsValidationResult, Tristate;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
// ignore: implementation_imports
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(280, 140);

EditableTextState _editable(WidgetTester tester) => tester.state<EditableTextState>(find.byType(EditableText));

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
}

const _long = 'one\ntwo\nthree\nfour';

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('rest', (tester) async {
        await pumpGlaze(
          tester,
          GlazeTextarea(width: 240, defaultValue: 'Write the release notes.', semanticLabel: 'Message'),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'textarea/rest-${mode.name}');
      });

      testWidgets('focused, multi-line', (tester) async {
        await pumpGlaze(
          tester,
          GlazeTextarea(width: 240, defaultValue: _long, minLines: 2, semanticLabel: 'Message'),
          mode: mode,
          size: _size,
        );
        await _focus(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'textarea/focused-${mode.name}');
      });

      testWidgets('placeholder', (tester) async {
        await pumpGlaze(
          tester,
          const Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              GlazeTextarea(width: 240, placeholder: 'Message Acme', semanticLabel: 'A'),
              GlazeTextarea(width: 240, minLines: 2, placeholder: '给 Acme 发消息', semanticLabel: 'B'),
            ],
          ),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'textarea/placeholder-${mode.name}');
      });

      testWidgets('disabled', (tester) async {
        await pumpGlaze(
          tester,
          GlazeTextarea(
            width: 240,
            defaultValue: 'Locked by policy',
            disabled: Readable.constant(true),
            semanticLabel: 'Message',
          ),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'textarea/disabled-${mode.name}');
      });

      testWidgets('invalid', (tester) async {
        await pumpGlaze(
          tester,
          GlazeTextarea(
            width: 240,
            defaultValue: 'Too long to send',
            invalid: Readable.constant(true),
            semanticLabel: 'Message',
          ),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'textarea/invalid-${mode.name}');
      });
    });
  }

  group('size', () {
    Future<double> heightOf(WidgetTester tester, Signal<String> text, {int minLines = 1, int maxLines = 4}) async {
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          minLines: minLines,
          maxLines: maxLines,
          semanticLabel: 'M',
        ),
        size: const Size(280, 300),
      );
      return tester.getSize(find.byType(GlazeTextarea)).height;
    }

    testWidgets('one line is a control height', (tester) async {
      final h = await heightOf(tester, signal(''));
      final t = GlazeTheme.of(tester.element(find.byType(GlazeTextarea)));
      expect(h, closeTo(t.size.control, 0.01));
    });

    testWidgets('grows a body line per line up to maxLines, then scrolls', (tester) async {
      final text = signal('');
      final one = await heightOf(tester, text);
      final t = GlazeTheme.of(tester.element(find.byType(GlazeTextarea)));
      text.value = 'a\nb';
      await tester.pump();
      expect(tester.getSize(find.byType(GlazeTextarea)).height, closeTo(one + (t.size.text * t.size.bodyLine), 0.5));
      text.value = 'a\nb\nc\nd';
      await tester.pump();
      final four = tester.getSize(find.byType(GlazeTextarea)).height;
      expect(four, closeTo(one + 3 * (t.size.text * t.size.bodyLine), 0.5));
      text.value = List.generate(12, (i) => 'line $i').join('\n');
      await tester.pump();
      expect(tester.getSize(find.byType(GlazeTextarea)).height, four, reason: 'capped at maxLines');
      final scroll = tester.state<ScrollableState>(
        find.descendant(of: find.byType(GlazeTextarea), matching: find.byType(Scrollable)),
      );
      expect(scroll.position.maxScrollExtent, greaterThan(0));
    });

    testWidgets('minLines reserves room', (tester) async {
      final three = await heightOf(tester, signal(''), minLines: 3);
      final t = GlazeTheme.of(tester.element(find.byType(GlazeTextarea)));
      expect(three, closeTo(t.size.control + 2 * (t.size.text * t.size.bodyLine), 0.5));
    });
  });

  group('submit', () {
    testWidgets('Enter submits with submitOnEnter and inserts no newline', (tester) async {
      final text = signal('');
      final sent = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          submitOnEnter: true,
          onSubmit: sent.add,
          semanticLabel: 'M',
        ),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('hello');
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(sent, ['hello']);
      expect(text.value, 'hello');
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('Shift+Enter is not consumed: the newline goes through', (tester) async {
      final text = signal('');
      final sent = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          submitOnEnter: true,
          onSubmit: sent.add,
          semanticLabel: 'M',
        ),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('hello');
      await tester.pump();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
      final handled = await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
      expect(sent, isEmpty);
      expect(handled, isFalse);
      // The platform delivers the newline as text.
      tester.testTextInput.enterText('hello\n');
      await tester.pump();
      expect(text.value, 'hello\n');
    });

    testWidgets('without submitOnEnter Enter is left to the platform', (tester) async {
      final sent = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(width: 240, onSubmit: sent.add, semanticLabel: 'M'),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('a');
      await tester.pump();
      final handled = await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(handled, isFalse);
      expect(sent, isEmpty);
    });

    testWidgets('Enter while composing confirms the composition, never submits', (tester) async {
      final sent = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(width: 240, submitOnEnter: true, onSubmit: sent.add, semanticLabel: 'M'),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.updateEditingValue(
        const TextEditingValue(
          text: 'nihao',
          selection: TextSelection.collapsed(offset: 5),
          composing: TextRange(start: 0, end: 5),
        ),
      );
      await tester.pump();
      final handled = await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(handled, isFalse);
      expect(sent, isEmpty);
      // The IME commits: the composition ends, then Enter submits.
      tester.testTextInput.updateEditingValue(
        const TextEditingValue(text: '你好', selection: TextSelection.collapsed(offset: 2)),
      );
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(sent, ['你好']);
    });

    testWidgets('a disabled textarea takes no Enter', (tester) async {
      final sent = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          submitOnEnter: true,
          onSubmit: sent.add,
          disabled: Readable.constant(true),
          semanticLabel: 'M',
        ),
        size: _size,
      );
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(sent, isEmpty);
    });
  });

  group('state', () {
    testWidgets('the signal stays in sync both ways', (tester) async {
      final text = signal('start');
      final edits = <String>[];
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (next, _) {
            text.value = next;
            edits.add(next);
          },
          semanticLabel: 'M',
        ),
        size: _size,
      );
      expect(_editable(tester).textEditingValue.text, 'start');
      await _focus(tester);
      tester.testTextInput.enterText('typed\nlines');
      await tester.pump();
      expect(text.value, 'typed\nlines');
      expect(edits, ['typed\nlines']);
      text.value = 'from outside';
      await tester.pump();
      await tester.pump();
      expect(_editable(tester).textEditingValue.text, 'from outside');
      expect(_editable(tester).textEditingValue.selection.baseOffset, 12);
      expect(edits, ['typed\nlines'], reason: 'writes to the signal are not edits');
    });

    testWidgets('maxLength caps the text', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          maxLength: 5,
          semanticLabel: 'M',
        ),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('abcdefgh');
      await tester.pump();
      expect(text.value, 'abcde');
    });

    testWidgets('readOnly is selectable but not editable', (tester) async {
      final text = signal('fixed');
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          readOnly: Readable.constant(true),
          semanticLabel: 'M',
        ),
        size: _size,
      );
      expect(_editable(tester).widget.readOnly, isTrue);
    });
  });

  group('field', () {
    testWidgets('a press on the label focuses the textarea; invalid and hint flow in', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        SizedBox(
          width: 260,
          child: GlazeField(
            label: 'Message',
            description: 'Sent to Acme.',
            error: Readable.constant('Too long.'),
            control: (context, c) => GlazeTextarea(
              invalid: c.invalid,
              disabled: c.disabled,
              focusNode: c.focusNode,
              semanticLabel: c.semanticLabel,
              semanticHint: c.semanticHint,
              isRequired: c.isRequired,
            ),
          ),
        ),
        size: const Size(300, 200),
      );
      expect(_editable(tester).widget.focusNode.hasFocus, isFalse);
      await tester.tap(find.text('Message'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.label, 'Message');
      expect(data.hint, contains('Too long.'));
      expect(data.validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });

    testWidgets('a disabled field disables the textarea', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 260,
          child: GlazeField(
            label: 'Message',
            disabled: Readable.constant(true),
            control: (context, c) =>
                GlazeTextarea(disabled: c.disabled, focusNode: c.focusNode, semanticLabel: c.semanticLabel),
          ),
        ),
        size: const Size(300, 200),
      );
      await tester.tap(find.text('Message'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isFalse);
    });
  });

  group('shortcuts', () {
    testWidgets('Cmd+A selects all lines', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      await pumpGlaze(
        tester,
        GlazeTextarea(width: 240, defaultValue: _long, semanticLabel: 'M'),
        size: _size,
      );
      await _focus(tester);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.metaLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyA);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.metaLeft);
      await tester.pump();
      final sel = _editable(tester).textEditingValue.selection;
      expect((sel.start, sel.end), (0, _long.length));
    });
  });

  group('semantics', () {
    testWidgets('a multi-line text field with a name and a hint', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        GlazeTextarea(
          width: 240,
          defaultValue: 'hi',
          semanticLabel: 'Message',
          semanticHint: Readable.constant('Enter sends.'),
        ),
        size: _size,
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isTextField, isTrue);
      expect(data.flagsCollection.isMultiline, isTrue);
      expect(data.flagsCollection.isEnabled, Tristate.isTrue);
      expect(data.label, 'Message');
      expect(data.hint, 'Enter sends.');
      expect(data.value, 'hi');
      handle.dispose();
    });
  });
}
