import 'dart:ui' show SemanticsValidationResult, Tristate;

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
// ignore: implementation_imports
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(280, 110);

EditableTextState _editable(WidgetTester tester) => tester.state<EditableTextState>(find.byType(EditableText));

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
}

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pump();
}

Future<void> _type(WidgetTester tester, String text) async {
  tester.testTextInput.enterText(text);
  await tester.pump();
}

Future<void> _enter(WidgetTester tester) async {
  await tester.testTextInput.receiveAction(TextInputAction.done);
  await tester.pump();
}

Signal<List<String>> _tags([List<String> tags = const []]) => signal([...tags]);

Widget _input(
  Signal<List<String>> tokens, {
  Signal<String>? text,
  String? placeholder = 'Add a tag',
  bool? invalid,
  bool? disabled,
  int? maxTokens,
  String? Function(String)? parse,
  ValueChanged<List<String>>? onChange,
  ValueChanged<String>? onRejected,
  FocusNode? focusNode,
}) => GlazeTokenInput<String>(
  width: 240,
  value: tokens,
  inputValue: text,
  onInputValueChange: text == null
      ? null
      : (v, _) {
          text.value = v;
        },
  placeholder: placeholder,
  invalid: invalid == true ? Readable.constant(true) : null,
  disabled: disabled == true ? Readable.constant(true) : null,
  maxTokens: maxTokens,
  parse: parse,
  onValueChange: (next, _) {
    tokens.value = next;
    onChange?.call(next);
  },
  onRejected: onRejected,
  focusNode: focusNode,
  semanticLabel: 'Tags',
);

const _many = ['design', 'flutter', 'macOS', 'rill', 'glaze', 'wall', 'composer', 'a-rather-long-tag', '日本語', 'ok'];

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('empty', (tester) async {
        await pumpGlaze(tester, _input(_tags()), mode: mode, size: _size);
        await expectGolden(tester, 'token_input/empty-${mode.name}');
      });

      testWidgets('with tokens, focused', (tester) async {
        await pumpGlaze(tester, _input(_tags(['design', 'flutter'])), mode: mode, size: _size);
        await _focus(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'token_input/tokens-${mode.name}');
      });

      testWidgets('a token selected', (tester) async {
        await pumpGlaze(tester, _input(_tags(['design', 'flutter'])), mode: mode, size: _size);
        await _focus(tester);
        await _key(tester, LogicalKeyboardKey.backspace);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'token_input/selected-${mode.name}');
      });

      testWidgets('wrapping', (tester) async {
        await pumpGlaze(
          tester,
          _input(_tags(_many), text: signal('draft')),
          mode: mode,
          size: const Size(280, 150),
        );
        await expectGolden(tester, 'token_input/wrapping-${mode.name}');
      });

      testWidgets('invalid', (tester) async {
        await pumpGlaze(tester, _input(_tags(['not an email']), invalid: true), mode: mode, size: _size);
        await expectGolden(tester, 'token_input/invalid-${mode.name}');
      });

      testWidgets('disabled', (tester) async {
        await pumpGlaze(tester, _input(_tags(['design', 'flutter']), disabled: true), mode: mode, size: _size);
        await expectGolden(tester, 'token_input/disabled-${mode.name}');
      });
    });
  }

  group('adding', () {
    testWidgets('Enter adds the draft as a token and clears it', (tester) async {
      final tokens = _tags();
      final text = signal('');
      final changes = <List<String>>[];
      await pumpGlaze(
        tester,
        _input(tokens, text: text, onChange: changes.add),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'design');
      await _enter(tester);
      expect(tokens.value, ['design']);
      expect(text.value, '');
      expect(changes, [
        ['design'],
      ]);
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('a comma ends a token', (tester) async {
      final tokens = _tags();
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _type(tester, 'a');
      await _type(tester, 'a,');
      expect(tokens.value, ['a']);
      expect(text.value, '');
      await _type(tester, 'b');
      await _type(tester, 'b，');
      expect(tokens.value, ['a', 'b'], reason: 'the full-width comma too');
    });

    testWidgets('pasting "a, b, c" adds three', (tester) async {
      final tokens = _tags();
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _type(tester, 'a, b, c');
      expect(tokens.value, ['a', 'b', 'c']);
      expect(text.value, '');
    });

    testWidgets('an invalid draft is rejected and kept', (tester) async {
      final tokens = _tags();
      final text = signal('');
      final rejected = <String>[];
      await pumpGlaze(
        tester,
        _input(tokens, text: text, parse: (s) => s.contains('@') ? s : null, onRejected: rejected.add),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'nope');
      await _enter(tester);
      expect(tokens.value, isEmpty);
      expect(text.value, 'nope');
      expect(rejected, ['nope']);
      await _type(tester, 'nope,');
      expect(tokens.value, isEmpty);
      expect(text.value, 'nope', reason: 'the comma is dropped, the draft kept');
      await _type(tester, 'me@wall.app');
      await _enter(tester);
      expect(tokens.value, ['me@wall.app']);
      expect(text.value, '');
    });

    testWidgets('a paste keeps only the rejected parts', (tester) async {
      final tokens = _tags();
      final text = signal('');
      await pumpGlaze(
        tester,
        _input(tokens, text: text, parse: (s) => s == 'bad' ? null : s),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'a, bad, c');
      expect(tokens.value, ['a', 'c']);
      expect(text.value, 'bad');
    });

    testWidgets('duplicates and an empty draft are not added', (tester) async {
      final tokens = _tags(['a']);
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _type(tester, 'a');
      await _enter(tester);
      expect(tokens.value, ['a']);
      expect(text.value, 'a');
      await _type(tester, '   ');
      await _enter(tester);
      expect(tokens.value, ['a']);
    });

    testWidgets('maxTokens is enforced', (tester) async {
      final tokens = _tags();
      final text = signal('');
      final rejected = <String>[];
      await pumpGlaze(
        tester,
        _input(tokens, text: text, maxTokens: 2, onRejected: rejected.add),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'a, b, c');
      expect(tokens.value, ['a', 'b']);
      expect(text.value, 'c');
      expect(rejected, ['c']);
      await _enter(tester);
      expect(tokens.value, ['a', 'b']);
    });

    testWidgets('IME composition adds nothing', (tester) async {
      final tokens = _tags();
      await pumpGlaze(tester, _input(tokens), size: _size);
      await _focus(tester);
      tester.testTextInput.updateEditingValue(
        const TextEditingValue(
          text: 'nihao,',
          selection: TextSelection.collapsed(offset: 6),
          composing: TextRange(start: 0, end: 6),
        ),
      );
      await tester.pump();
      expect(tokens.value, isEmpty);
    });

    testWidgets('a non-string token type uses parse and tokenLabel', (tester) async {
      final tokens = signal(<int>[]);
      await pumpGlaze(
        tester,
        GlazeTokenInput<int>(
          width: 240,
          value: tokens,
          onValueChange: (v, _) => tokens.value = v,
          parse: int.tryParse,
          tokenLabel: (n) => '#$n',
          placeholder: 'Ports',
        ),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '80, x, 443');
      expect(tokens.value, [80, 443]);
      expect(find.text('#80'), findsOneWidget);
      expect(find.text('#443'), findsOneWidget);
    });
  });

  group('selecting and removing', () {
    testWidgets('Backspace on an empty draft selects the last token; a second removes it', (tester) async {
      final tokens = _tags(['a', 'b', 'c']);
      final changes = <List<String>>[];
      await pumpGlaze(tester, _input(tokens, onChange: changes.add), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a', 'b', 'c']);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a', 'b']);
      expect(changes, [
        ['a', 'b'],
      ]);
      await _key(tester, LogicalKeyboardKey.backspace);
      await _key(tester, LogicalKeyboardKey.delete);
      expect(tokens.value, ['a']);
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('Backspace in the middle of a draft edits the text', (tester) async {
      final tokens = _tags(['a']);
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _type(tester, 'xy');
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a']);
      expect(text.value, 'x');
    });

    testWidgets('arrows move between tokens and back to the draft', (tester) async {
      final tokens = _tags(['a', 'b', 'c']);
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.arrowLeft); // c
      await _key(tester, LogicalKeyboardKey.arrowLeft); // b
      await _key(tester, LogicalKeyboardKey.arrowLeft); // a
      await _key(tester, LogicalKeyboardKey.arrowLeft); // stays on a
      await _key(tester, LogicalKeyboardKey.delete); // removes a
      expect(tokens.value, ['b', 'c']);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _key(tester, LogicalKeyboardKey.arrowRight); // b -> c
      await _key(tester, LogicalKeyboardKey.arrowRight); // c -> draft
      await _type(tester, 'z');
      expect(text.value, 'z', reason: 'typing goes to the draft again');
      expect(tokens.value, ['b', 'c']);
    });

    testWidgets('typing or Escape leaves a selected token alone', (tester) async {
      final tokens = _tags(['a', 'b']);
      final text = signal('');
      await pumpGlaze(tester, _input(tokens, text: text), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.backspace);
      await _key(tester, LogicalKeyboardKey.escape);
      await _key(tester, LogicalKeyboardKey.backspace);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a'], reason: 'Escape cleared the selection: select, then remove');
      await _key(tester, LogicalKeyboardKey.backspace);
      await _type(tester, 'q');
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a']);
    });

    testWidgets('the remove button removes its token', (tester) async {
      final handle = tester.ensureSemantics();
      final tokens = _tags(['a', 'b', 'c']);
      await pumpGlaze(tester, _input(tokens), size: _size);
      await tester.tap(find.bySemanticsLabel('Remove b'));
      await tester.pump();
      expect(tokens.value, ['a', 'c']);
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue, reason: 'focus goes to the draft');
      handle.dispose();
    });

    testWidgets('a disabled or read-only field has no remove buttons and keeps its tokens', (tester) async {
      final handle = tester.ensureSemantics();
      final tokens = _tags(['a']);
      await pumpGlaze(
        tester,
        GlazeTokenInput<String>(
          width: 240,
          value: tokens,
          onValueChange: (v, _) => tokens.value = v,
          readOnly: Readable.constant(true),
          semanticLabel: 'Tags',
        ),
        size: _size,
      );
      expect(find.bySemanticsLabel('Remove a'), findsNothing);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.backspace);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(tokens.value, ['a']);
      handle.dispose();
    });
  });

  group('state', () {
    testWidgets('the tokens signal is two-way', (tester) async {
      final tokens = _tags(['a']);
      await pumpGlaze(tester, _input(tokens), size: _size);
      expect(find.text('a'), findsOneWidget);
      tokens.value = ['a', 'b', 'c'];
      await tester.pump();
      expect(find.text('b'), findsOneWidget);
      expect(find.text('c'), findsOneWidget);
      tokens.value = [];
      await tester.pump();
      expect(find.text('a'), findsNothing);
      expect(find.text('Add a tag'), findsOneWidget);
    });

    testWidgets('the draft signal is two-way', (tester) async {
      final text = signal('seed');
      await pumpGlaze(tester, _input(_tags(), text: text), size: _size);
      expect(_editable(tester).textEditingValue.text, 'seed');
      text.value = 'from outside';
      await tester.pump();
      await tester.pump();
      expect(_editable(tester).textEditingValue.text, 'from outside');
      await _focus(tester);
      await _type(tester, 'typed');
      expect(text.value, 'typed');
    });

    testWidgets('the placeholder shows only with no token and no draft', (tester) async {
      final tokens = _tags();
      await pumpGlaze(tester, _input(tokens), size: _size);
      expect(find.text('Add a tag'), findsOneWidget);
      tokens.value = ['a'];
      await tester.pump();
      expect(find.text('Add a tag'), findsNothing);
    });
  });

  group('field', () {
    testWidgets('a press on the label focuses the draft; invalid and hint flow in', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        SizedBox(
          width: 260,
          child: GlazeField(
            label: 'Targets',
            description: 'Press Enter to add.',
            error: Readable.constant('Too many.'),
            control: (context, c) => GlazeTokenInput<String>(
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
      await tester.tap(find.text('Targets'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.label, 'Targets');
      expect(data.hint, contains('Too many.'));
      expect(data.validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });
  });

  group('semantics', () {
    testWidgets('each token is labelled and has a named remove button', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _input(_tags(['alpha', 'beta'])), size: _size);
      for (final name in ['alpha', 'beta']) {
        final chip = tester.getSemantics(find.bySemanticsLabel(name)).getSemanticsData();
        expect(chip.label, name);
        final remove = tester.getSemantics(find.bySemanticsLabel('Remove $name')).getSemanticsData();
        expect(remove.flagsCollection.isButton, isTrue);
        expect(remove.hasAction(SemanticsAction.tap), isTrue);
      }
      final field = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(field.flagsCollection.isTextField, isTrue);
      expect(field.flagsCollection.isEnabled, Tristate.isTrue);
      expect(field.label, 'Tags');
      handle.dispose();
    });

    testWidgets('a selected token is announced selected', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _input(_tags(['alpha', 'beta'])), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.backspace);
      final chip = tester.getSemantics(find.bySemanticsLabel('beta')).getSemanticsData();
      expect(chip.flagsCollection.isSelected, Tristate.isTrue);
      handle.dispose();
    });
  });
}
