import 'dart:ui' show SemanticsValidationResult, Tristate;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(320, 72);

EditableTextState _editable(WidgetTester tester) => tester.state<EditableTextState>(find.byType(EditableText));

String _text(WidgetTester tester) => _editable(tester).textEditingValue.text;

/// The active box: the selected character's index, or the caret's.
int _active(WidgetTester tester) => _editable(tester).textEditingValue.selection.start;

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(GlazeOtpInput));
  await tester.pump();
}

/// Types [chars] one at a time, as the text input client reports them: each
/// replaces the selection.
Future<void> _type(WidgetTester tester, String chars) async {
  for (final c in chars.split('')) {
    final v = _editable(tester).textEditingValue;
    final s = v.selection;
    final text = v.text.replaceRange(s.start, s.end, c);
    tester.testTextInput.updateEditingValue(
      TextEditingValue(
        text: text,
        selection: TextSelection.collapsed(offset: s.start + 1),
      ),
    );
    await tester.pump();
  }
}

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pump();
}

Future<void> _paste(WidgetTester tester, String clip) async {
  tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
    if (call.method == 'Clipboard.getData') return <String, dynamic>{'text': clip};
    if (call.method == 'Clipboard.hasStrings') return <String, dynamic>{'value': true};
    return null;
  });
  addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
  await tester.sendKeyDownEvent(LogicalKeyboardKey.meta);
  await tester.sendKeyEvent(LogicalKeyboardKey.keyV);
  await tester.sendKeyUpEvent(LogicalKeyboardKey.meta);
  await tester.pump();
}

/// [pumpGlaze] on the macOS shortcuts (Cmd chords), chosen when the tree is
/// built; reset before the test's invariants are checked.
Future<void> _pump(WidgetTester tester, Widget child, {GlazeMode mode = GlazeMode.light, Size size = _size}) {
  debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
  addTearDown(() => debugDefaultTargetPlatformOverride = null);
  return pumpGlaze(tester, child, mode: mode, size: size);
}

Widget _otp({
  Signal<String>? value,
  String defaultValue = '',
  ValueChanged<String>? onChange,
  bool writeBack = true,
  int length = 6,
  List<int>? groups,
  GlazeOtpPattern? pattern,
  String Function(String)? normalize,
  ValueChanged<String>? onComplete,
  Readable<bool>? disabled,
  Readable<bool>? invalid,
  bool obscure = false,
  bool autofocus = false,
}) => GlazeOtpInput(
  value: value,
  defaultValue: defaultValue,
  onValueChange: value == null && onChange == null
      ? null
      : (code, _) {
          if (writeBack) value?.value = code;
          onChange?.call(code);
        },
  length: length,
  groups: groups,
  pattern: pattern,
  normalize: normalize,
  onValueCommit: onComplete == null ? null : (code, _) => onComplete(code),
  disabled: disabled,
  invalid: invalid,
  obscure: obscure,
  autofocus: autofocus,
  semanticLabel: 'Pairing code',
);

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);
  // Cmd chords: the shortcuts are chosen when the tree is built.

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('empty', (tester) async {
        await _pump(
          tester,
          _otp(groups: const [3, 3]),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'otp_input/empty-${mode.name}');
      });

      testWidgets('focused, partially filled', (tester) async {
        await _pump(
          tester,
          _otp(value: signal('123'), groups: const [3, 3]),
          mode: mode,
          size: _size,
        );
        await _focus(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'otp_input/focused-${mode.name}');
      });

      testWidgets('full', (tester) async {
        await _pump(
          tester,
          _otp(value: signal('482915'), groups: const [3, 3]),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'otp_input/full-${mode.name}');
      });

      testWidgets('invalid', (tester) async {
        await _pump(
          tester,
          _otp(value: signal('000000'), groups: const [3, 3], invalid: Readable.constant(true)),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'otp_input/invalid-${mode.name}');
      });

      testWidgets('disabled', (tester) async {
        await _pump(
          tester,
          _otp(value: signal('4829'), groups: const [3, 3], disabled: Readable.constant(true)),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'otp_input/disabled-${mode.name}');
      });
    });
  }

  group('typing', () {
    testWidgets('digits advance the active box', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      expect(_active(tester), 0);
      await _type(tester, '12');
      expect(value.value, '12');
      expect(_active(tester), 2);
      expect(find.text('1'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
    });

    testWidgets('a non-matching character is rejected', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _type(tester, '1a-2 ');
      expect(value.value, '12');
      expect(_active(tester), 2);
    });

    testWidgets('normalize maps typing, paste and outside writes before the pattern', (tester) async {
      final value = signal('');
      String? done;
      await _pump(
        tester,
        _otp(
          value: value,
          length: 8,
          groups: const [4, 4],
          pattern: GlazeOtpPattern.alphanumeric,
          normalize: (s) => s.toUpperCase(),
          onComplete: (c) => done = c,
        ),
        size: const Size(520, 120),
      );
      await _focus(tester);
      await _type(tester, 'bc');
      expect(value.value, 'BC');
      expect(find.text('B'), findsOneWidget);
      await _paste(tester, 'bcdf-ghjk');
      expect(value.value, 'BCDFGHJK');
      expect(done, 'BCDFGHJK');
      value.value = 'wxyz';
      await tester.pump();
      expect(value.value, 'WXYZ');
    });

    testWidgets('alphanumeric accepts letters, a RegExp is each-character', (tester) async {
      final a = signal('');
      await _pump(
        tester,
        _otp(value: a, pattern: GlazeOtpPattern.alphanumeric, length: 4),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'a1-B');
      expect(a.value, 'a1B');
    });

    testWidgets('a RegExp pattern is checked per character', (tester) async {
      final hex = signal('');
      await _pump(
        tester,
        _otp(value: hex, pattern: GlazeOtpPattern.regExp(RegExp(r'[0-9A-F]', caseSensitive: false)), length: 4),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, 'zFg9');
      expect(hex.value, 'F9');
    });

    testWidgets('typing in a full code replaces the active character', (tester) async {
      final value = signal('123456');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      expect(_active(tester), 5);
      await _type(tester, '9');
      expect(value.value, '123459');
      expect(_active(tester), 5);
    });

    testWidgets('Backspace clears and moves back', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _type(tester, '123');
      expect(_active(tester), 3);
      // The platform deletes the character before the caret.
      tester.testTextInput.updateEditingValue(
        const TextEditingValue(text: '12', selection: TextSelection.collapsed(offset: 2)),
      );
      await tester.pump();
      expect(value.value, '12');
      expect(_active(tester), 2);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.value, '1');
      expect(_active(tester), 1);
    });

    testWidgets('Backspace on a full code empties the last box and keeps it active', (tester) async {
      final value = signal('123456');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(value.value, '12345');
      expect(_active(tester), 5);
    });
  });

  group('keys', () {
    testWidgets('arrows, Home and End move the active box', (tester) async {
      final value = signal('1234');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      expect(_active(tester), 4);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_active(tester), 3);
      expect(_editable(tester).textEditingValue.selection.end, 4);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_active(tester), 1);
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_active(tester), 2);
      await _key(tester, LogicalKeyboardKey.home);
      expect(_active(tester), 0);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      expect(_active(tester), 0);
      await _key(tester, LogicalKeyboardKey.end);
      expect(_active(tester), 4);
      await _key(tester, LogicalKeyboardKey.arrowRight);
      expect(_active(tester), 4);
    });

    testWidgets('typing after moving back replaces that box', (tester) async {
      final value = signal('1234');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _type(tester, '9');
      expect(value.value, '1294');
      expect(_active(tester), 3);
    });

    testWidgets('pressing a box makes it active', (tester) async {
      final value = signal('1234');
      await _pump(tester, _otp(value: value), size: _size);
      final boxes = find.byType(SizedBox).evaluate().where((e) => (e.widget as SizedBox).width == 36).toList();
      expect(boxes.length, 6);
      await tester.tapAt(tester.getCenter(find.byWidget(boxes[1].widget)));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
      expect(_active(tester), 1);
      await tester.tapAt(tester.getCenter(find.byWidget(boxes[5].widget)));
      await tester.pump();
      expect(_active(tester), 4);
    });
  });

  group('paste', () {
    testWidgets('a code fills every box at once', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _paste(tester, '123456');
      expect(value.value, '123456');
      expect(_text(tester), '123456');
      expect(_active(tester), 5);
    });

    testWidgets('spaces and dashes are stripped', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _paste(tester, ' 123-456 ');
      expect(value.value, '123456');
    });

    testWidgets('a too-long value is cut', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _paste(tester, '12345678');
      expect(value.value, '123456');
    });

    testWidgets('a paste replaces a partial code', (tester) async {
      final value = signal('12');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _paste(tester, '987654');
      expect(value.value, '987654');
    });

    testWidgets('alphanumeric keeps letters', (tester) async {
      final value = signal('');
      await _pump(
        tester,
        _otp(value: value, length: 8, pattern: GlazeOtpPattern.alphanumeric),
        size: const Size(420, 72),
      );
      await _focus(tester);
      await _paste(tester, 'ab12-cd34');
      expect(value.value, 'ab12cd34');
    });
  });

  group('onComplete', () {
    testWidgets('fires once each time the code becomes full', (tester) async {
      final done = <String>[];
      final value = signal('');
      await _pump(
        tester,
        _otp(value: value, onComplete: done.add),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '12345');
      expect(done, isEmpty);
      await _type(tester, '6');
      expect(done, ['123456']);
      // Selection moves and deleting do not fire it.
      await _key(tester, LogicalKeyboardKey.arrowLeft);
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(done, ['123456']);
      expect(value.value, '12346');
      await _type(tester, '78');
      expect(value.value, '123478');
      expect(done, ['123456', '123478']);
    });

    testWidgets('an initial full value does not fire', (tester) async {
      final done = <String>[];
      await _pump(
        tester,
        _otp(value: signal('111111'), onComplete: done.add),
        size: _size,
      );
      expect(done, isEmpty);
    });

    testWidgets('a paste completes it once', (tester) async {
      final done = <String>[];
      await _pump(
        tester,
        _otp(value: signal(''), onComplete: done.add),
        size: _size,
      );
      await _focus(tester);
      await _paste(tester, '654321');
      expect(done, ['654321']);
    });

    testWidgets('a write to the value is the app\'s own: it shows and is never reported', (tester) async {
      final done = <String>[];
      final value = signal('');
      await _pump(
        tester,
        _otp(value: value, onComplete: done.add),
        size: _size,
      );
      value.value = '246810';
      await tester.pump();
      expect(done, isEmpty);
      expect(find.text('0'), findsOneWidget);
    });
  });

  group('state', () {
    testWidgets('controlled: typing asks, the app writes its source in the callback and the code follows', (
      tester,
    ) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      await _focus(tester);
      await _type(tester, '12');
      expect(value.value, '12');
      value.value = '9876';
      await tester.pump();
      expect(_text(tester), '9876');
      expect(find.text('9'), findsOneWidget);
      expect(_active(tester), 4);
    });

    testWidgets('an outside write is filtered and cut; the fit is asked of the app, which may follow', (tester) async {
      final value = signal('');
      await _pump(tester, _otp(value: value), size: _size);
      value.value = '12-34-56-78';
      await tester.pump();
      expect(value.value, '123456');
      expect(_text(tester), '123456');
    });

    testWidgets('an initial value is filtered for display', (tester) async {
      final value = signal('1x2');
      await _pump(tester, _otp(value: value), size: _size);
      await tester.pump();
      expect(value.value, '1x2');
      expect(_text(tester), '12');
    });

    testWidgets('a defaultValue is filtered and the own state corrected', (tester) async {
      final seen = <String>[];
      await _pump(
        tester,
        _otp(defaultValue: '1x2', onChange: seen.add),
        size: _size,
      );
      await tester.pump();
      expect(_text(tester), '12');
      await _focus(tester);
      await _type(tester, '3');
      expect(_text(tester), '123');
      expect(seen.last, '123');
    });

    testWidgets('controlled read-only: typing asks and the code stays put', (tester) async {
      final value = signal('12');
      final asked = <String>[];
      await _pump(
        tester,
        _otp(value: value, onChange: asked.add, writeBack: false),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '3');
      expect(asked, ['123']);
      expect(value.value, '12');
      expect(_text(tester), '12');
    });

    testWidgets('uncontrolled: cancel keeps the code, override writes another, the commit follows the write', (
      tester,
    ) async {
      var mode = 'ok';
      final commits = <String>[];
      await _pump(
        tester,
        GlazeOtpInput(
          length: 4,
          onValueChange: (next, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override('9999');
          },
          onValueCommit: (code, _) => commits.add(code),
        ),
        size: _size,
      );
      await _focus(tester);
      await _type(tester, '12');
      expect(_text(tester), '12');
      mode = 'cancel';
      await _type(tester, '3');
      expect(_text(tester), '12');
      mode = 'override';
      await _type(tester, '3');
      expect(_text(tester), '9999');
      expect(commits, ['9999']);
    });

    testWidgets('controlled with a write in the callback: the commit runs after the app followed', (tester) async {
      final value = signal('');
      final commits = <String>[];
      await _pump(
        tester,
        _otp(value: value, onComplete: commits.add),
        size: _size,
      );
      await _focus(tester);
      await _paste(tester, '123456');
      expect(value.value, '123456');
      expect(commits, ['123456']);
    });

    testWidgets('controlled read-only: a full code asked for is not committed', (tester) async {
      final value = signal('');
      final commits = <String>[];
      await _pump(
        tester,
        _otp(value: value, onComplete: commits.add, writeBack: false),
        size: _size,
      );
      await _focus(tester);
      await _paste(tester, '123456');
      expect(value.value, '');
      expect(commits, isEmpty);
    });

    testWidgets('owns its value when none is passed', (tester) async {
      await _pump(tester, _otp(), size: _size);
      await _focus(tester);
      await _type(tester, '42');
      expect(_text(tester), '42');
    });

    testWidgets('groups arrange the boxes without changing the length', (tester) async {
      await _pump(tester, _otp(groups: const [3, 3]), size: _size);
      final boxes = find.byType(SizedBox).evaluate().where((e) => (e.widget as SizedBox).width == 36);
      expect(boxes.length, 6);
      final w = tester.getSize(find.byType(GlazeOtpInput)).width;
      // 6 boxes, 4 gaps of 6, one dash between two gaps of the size gap.
      expect(w, greaterThan(6 * 36 + 4 * 6));
    });
  });

  group('disabled', () {
    testWidgets('takes no focus and no input', (tester) async {
      final off = signal(true);
      final value = signal('');
      await _pump(
        tester,
        _otp(value: value, disabled: off),
        size: _size,
      );
      await tester.tap(find.byType(GlazeOtpInput), warnIfMissed: false);
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isFalse);
      expect(_editable(tester).widget.readOnly, isTrue);
      expect(_editable(tester).widget.focusNode.canRequestFocus, isFalse);
      off.value = false;
      await tester.pump();
      await _focus(tester);
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('autofocus focuses the input', (tester) async {
      await _pump(tester, _otp(autofocus: true), size: _size);
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });
  });

  group('field', () {
    testWidgets('a press on the label focuses the code', (tester) async {
      final value = signal('');
      await _pump(
        tester,
        GlazeField(
          label: 'Code',
          control: (context, c) => GlazeOtpInput(
            value: value,
            onValueChange: (v, _) => value.value = v,
            focusNode: c.focusNode,
            invalid: c.invalid,
            disabled: c.disabled,
            semanticLabel: c.semanticLabel,
            semanticHint: c.semanticHint,
          ),
        ),
        size: const Size(320, 120),
      );
      await tester.tap(find.text('Code'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
      await _type(tester, '7');
      expect(value.value, '7');
    });

    testWidgets('the field error marks the code invalid', (tester) async {
      final handle = tester.ensureSemantics();
      final error = signal<String?>('That code is not right.');
      await _pump(
        tester,
        GlazeField(
          label: 'Code',
          error: error,
          control: (context, c) => GlazeOtpInput(
            focusNode: c.focusNode,
            invalid: c.invalid,
            semanticLabel: c.semanticLabel,
            semanticHint: c.semanticHint,
          ),
        ),
        size: const Size(320, 140),
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.validationResult, SemanticsValidationResult.invalid);
      expect(data.label, 'Code');
      expect(data.hint, 'That code is not right.');
      handle.dispose();
    });
  });

  group('semantics', () {
    testWidgets('one labelled text field carrying the value', (tester) async {
      final handle = tester.ensureSemantics();
      await _pump(tester, _otp(value: signal('4829')), size: _size);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isTextField, isTrue);
      expect(data.flagsCollection.isObscured, isFalse);
      expect(data.flagsCollection.isEnabled, Tristate.isTrue);
      expect(data.label, 'Pairing code');
      expect(data.value, '4829');
      // The boxes are not separate nodes.
      expect(find.semantics.byLabel('4'), findsNothing);
      handle.dispose();
    });

    testWidgets('an obscured code is not read out', (tester) async {
      final handle = tester.ensureSemantics();
      await _pump(tester, _otp(value: signal('4829'), obscure: true), size: _size);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isObscured, isTrue);
      expect(data.value, isNot(contains('4829')));
      expect(find.text('•'), findsNWidgets(4));
      handle.dispose();
    });

    testWidgets('invalid is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await _pump(tester, _otp(invalid: Readable.constant(true)), size: _size);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });

    testWidgets('disabled is announced', (tester) async {
      final handle = tester.ensureSemantics();
      await _pump(tester, _otp(disabled: Readable.constant(true)), size: _size);
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isEnabled, Tristate.isFalse);
      handle.dispose();
    });
  });
}
