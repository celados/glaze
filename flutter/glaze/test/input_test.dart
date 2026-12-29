import 'dart:ui' show PointerDeviceKind, Tristate;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(280, 72);

EditableTextState _editable(WidgetTester tester) => tester.state<EditableTextState>(find.byType(EditableText));

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
}

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('rest', (tester) async {
        await pumpGlaze(
          tester,
          const GlazeInput(width: 240, semanticLabel: 'Name'),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'input/rest-${mode.name}');
      });

      testWidgets('focused with a value', (tester) async {
        await pumpGlaze(
          tester,
          GlazeInput(width: 240, defaultValue: '7890', semanticLabel: 'Port'),
          mode: mode,
          size: _size,
        );
        await _focus(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'input/focused-${mode.name}');
      });

      testWidgets('placeholder', (tester) async {
        await pumpGlaze(
          tester,
          const Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              GlazeInput(width: 240, placeholder: 'Subscription URL', semanticLabel: 'URL'),
              GlazeInput(width: 240, placeholder: '搜索节点，例如 东京', semanticLabel: 'Search'),
            ],
          ),
          mode: mode,
          size: const Size(280, 104),
        );
        await expectGolden(tester, 'input/placeholder-${mode.name}');
      });

      testWidgets('disabled', (tester) async {
        await pumpGlaze(
          tester,
          GlazeInput(width: 240, defaultValue: '1.1.1.1', disabled: Readable.constant(true), semanticLabel: 'DNS'),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'input/disabled-${mode.name}');
      });

      testWidgets('invalid', (tester) async {
        await pumpGlaze(
          tester,
          GlazeInput(width: 240, defaultValue: '99999', invalid: Readable.constant(true), semanticLabel: 'Port'),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'input/invalid-${mode.name}');
      });

      testWidgets('search box with a clear button', (tester) async {
        await pumpGlaze(
          tester,
          GlazeInput(
            width: 240,
            defaultValue: '东京 Tokyo',
            placeholder: 'Search history',
            leadingIcon: iconSearch,
            clearable: true,
            semanticLabel: 'Search history',
          ),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'input/search-${mode.name}');
      });

      testWidgets('composing region', (tester) async {
        await pumpGlaze(
          tester,
          const GlazeInput(width: 240, semanticLabel: 'Name'),
          mode: mode,
          size: _size,
        );
        await _focus(tester);
        tester.testTextInput.updateEditingValue(
          const TextEditingValue(
            text: '你好',
            selection: TextSelection.collapsed(offset: 2),
            composing: TextRange(start: 0, end: 2),
          ),
        );
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'input/composing-${mode.name}');
      });
    });
  }

  group('text state', () {
    testWidgets('typing writes the signal and fires onChanged', (tester) async {
      final text = signal('');
      final changes = <String>[];
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (next, _) {
            text.value = next;
            changes.add(next);
          },
        ),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('abc');
      await tester.pump();
      expect(text.value, 'abc');
      expect(changes, ['abc']);
    });

    testWidgets('an outside write updates the text, caret at the end, without onChanged', (tester) async {
      final text = signal('one');
      final changes = <String>[];
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (next, _) {
            text.value = next;
            changes.add(next);
          },
        ),
        size: _size,
      );
      expect(_editable(tester).textEditingValue.text, 'one');
      text.value = 'hello world';
      await tester.pump();
      final v = _editable(tester).textEditingValue;
      expect(v.text, 'hello world');
      expect(v.selection, const TextSelection.collapsed(offset: 11));
      expect(changes, isEmpty);
    });

    testWidgets('it creates its own signal when none is passed', (tester) async {
      final changes = <String>[];
      await pumpGlaze(tester, GlazeInput(width: 240, onValueChange: (next, _) => changes.add(next)), size: _size);
      await _focus(tester);
      tester.testTextInput.enterText('x');
      await tester.pump();
      expect(changes, ['x']);
    });

    testWidgets('clear empties the text and keeps focus', (tester) async {
      final text = signal('hello');
      final node = FocusNode();
      addTearDown(node.dispose);
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, value: text, onValueChange: (v, _) => text.value = v, clearable: true, focusNode: node),
        size: _size,
      );
      await _focus(tester);
      expect(node.hasFocus, isTrue);
      await tester.tap(find.bySemanticsLabel('Clear'));
      await tester.pump();
      expect(text.value, '');
      expect(node.hasFocus, isTrue);
      expect(find.bySemanticsLabel('Clear'), findsNothing);
    });

    testWidgets('the clear button shows only while there is text', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, value: text, onValueChange: (v, _) => text.value = v, clearable: true),
        size: _size,
      );
      expect(find.bySemanticsLabel('Clear'), findsNothing);
      text.value = 'a';
      await tester.pump();
      expect(find.bySemanticsLabel('Clear'), findsOneWidget);
    });

    testWidgets('Enter calls onSubmitted and keeps focus', (tester) async {
      final submitted = <String>[];
      final node = FocusNode();
      addTearDown(node.dispose);
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, defaultValue: 'go', onSubmitted: submitted.add, focusNode: node),
        size: _size,
      );
      await _focus(tester);
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(submitted, ['go']);
      expect(node.hasFocus, isTrue);
    });

    testWidgets('maxLength and formatters apply', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          maxLength: 4,
          inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        ),
        size: _size,
      );
      await _focus(tester);
      tester.testTextInput.enterText('a1b2c3d4e5');
      await tester.pump();
      expect(text.value, '1234');
    });
  });

  group('states', () {
    testWidgets('disabled takes no focus and no pointer', (tester) async {
      final text = signal('x');
      final node = FocusNode();
      addTearDown(node.dispose);
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          disabled: Readable.constant(true),
          focusNode: node,
        ),
        size: _size,
      );
      await tester.tap(find.byType(GlazeInput), warnIfMissed: false);
      await tester.pump();
      expect(node.hasFocus, isFalse);
      node.requestFocus();
      await tester.pump();
      expect(node.hasFocus, isFalse);
      expect(node.canRequestFocus, isFalse);
    });

    testWidgets('disabled follows a readable', (tester) async {
      final off = signal(true);
      final node = FocusNode();
      addTearDown(node.dispose);
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, disabled: off, focusNode: node),
        size: _size,
      );
      expect(node.canRequestFocus, isFalse);
      off.value = false;
      await tester.pump();
      expect(node.canRequestFocus, isTrue);
      await _focus(tester);
      expect(node.hasFocus, isTrue);
    });

    testWidgets('read-only is focusable but cannot be edited', (tester) async {
      final text = signal('fixed');
      final node = FocusNode();
      addTearDown(node.dispose);
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          readOnly: Readable.constant(true),
          focusNode: node,
        ),
        size: _size,
      );
      await _focus(tester);
      expect(node.hasFocus, isTrue);
      // The engine's edits are refused: the text stays.
      tester.testTextInput.enterText('zzz');
      await tester.pump();
      expect(text.value, 'fixed');
    });

    testWidgets('read-only disables the clear button', (tester) async {
      final text = signal('fixed');
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (v, _) => text.value = v,
          clearable: true,
          readOnly: Readable.constant(true),
        ),
        size: _size,
      );
      await tester.tap(find.bySemanticsLabel('Clear'), warnIfMissed: false);
      await tester.pump();
      expect(text.value, 'fixed');
    });

    testWidgets('the mouse cursor is the text cursor', (tester) async {
      await pumpGlaze(tester, const GlazeInput(width: 240), size: _size);
      final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
      addTearDown(mouse.removePointer);
      await mouse.addPointer(location: tester.getCenter(find.byType(EditableText)));
      await tester.pump();
      expect(RendererBinding.instance.mouseTracker.debugDeviceActiveCursor(1), SystemMouseCursors.text);
    });
  });

  group('desktop shortcuts', () {
    testWidgets('Cmd+A selects all', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      await pumpGlaze(tester, GlazeInput(width: 240, defaultValue: 'hello world'), size: _size);
      await _focus(tester);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyA);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
      await tester.pump();
      final sel = _editable(tester).textEditingValue.selection;
      expect((sel.start, sel.end), (0, 11));
    });

    testWidgets('Cmd+C and Cmd+X use the clipboard, Cmd+V pastes', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      String? clipboard;
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'Clipboard.setData') {
          clipboard = (call.arguments as Map)['text'] as String?;
        } else if (call.method == 'Clipboard.getData') {
          return <String, dynamic>{'text': clipboard};
        } else if (call.method == 'Clipboard.hasStrings') {
          return <String, dynamic>{'value': clipboard != null};
        }
        return null;
      });
      addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
      final text = signal('cut me');
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, value: text, onValueChange: (v, _) => text.value = v),
        size: _size,
      );
      await _focus(tester);
      Future<void> chord(LogicalKeyboardKey key) async {
        await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
        await tester.sendKeyEvent(key);
        await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
        await tester.pump();
      }

      await chord(LogicalKeyboardKey.keyA);
      await chord(LogicalKeyboardKey.keyX);
      expect(clipboard, 'cut me');
      expect(text.value, '');
      await chord(LogicalKeyboardKey.keyV);
      await tester.pump();
      expect(text.value, 'cut me');
    });
  });

  group('semantics', () {
    testWidgets('a text field with a name, a hint and no obscuring', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          defaultValue: '7890',
          semanticLabel: 'Port',
          semanticHint: Readable.constant('The proxy listens here.'),
        ),
        size: _size,
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isTextField, isTrue);
      expect(data.flagsCollection.isObscured, isFalse);
      expect(data.flagsCollection.isEnabled, Tristate.isTrue);
      expect(data.label, 'Port');
      expect(data.hint, 'The proxy listens here.');
      expect(data.value, '7890');
      expect(data.validationResult, SemanticsValidationResult.none);
      expect(data.hasAction(SemanticsAction.moveCursorBackwardByCharacter), isTrue);
      handle.dispose();
    });

    testWidgets('invalid is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, semanticLabel: 'Port', invalid: Readable.constant(true)),
        size: _size,
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });

    testWidgets('a password is obscured', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, defaultValue: 'secret', obscure: true, semanticLabel: 'Password'),
        size: _size,
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isObscured, isTrue);
      expect(data.flagsCollection.isTextField, isTrue);
      expect(data.label, 'Password');
      expect(data.value, isNot(contains('secret')));
      handle.dispose();
    });

    testWidgets('the clear button is a named button', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        GlazeInput(width: 240, defaultValue: 'a', clearable: true, clearLabel: 'Clear search'),
        size: _size,
      );
      final data = tester.getSemantics(find.bySemanticsLabel('Clear search')).getSemanticsData();
      expect(data.flagsCollection.isButton, isTrue);
      expect(data.flagsCollection.isEnabled, Tristate.isTrue);
      expect(data.hasAction(SemanticsAction.tap), isTrue);
      handle.dispose();
    });
  });
}
