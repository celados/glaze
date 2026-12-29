// The inputs batch through its widgets: reasons and sources reach the change
// callbacks before the write, a cancel or override decides, and an agent
// calls the same funnels.
import 'dart:ui' show Tristate;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

Future<void> _tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  await tester.pump();
}

Future<void> _focus(WidgetTester tester, Finder f) async {
  await tester.tap(f);
  await tester.pump();
}

void main() {
  tearDown(() {
    AgentRegistry.enabled = false;
    AgentRegistry.reset();
  });

  group('switch', () {
    testWidgets('a press, Space and an agent ask with their reason and source; cancel keeps the state', (tester) async {
      AgentRegistry.enabled = true;
      final on = signal(false);
      final seen = <(bool, SwitchChangeReason, ChangeSource)>[];
      var cancel = false;
      await pumpGlaze(
        tester,
        GlazeSwitch(
          checked: on,
          label: 'Wi-Fi',
          onCheckedChange: (next, d) {
            seen.add((next, d.reason, d.source));
            if (cancel) {
              d.cancel();
            } else {
              on.value = next;
            }
          },
        ),
      );
      await tester.tap(find.text('Wi-Fi'));
      await tester.pump();
      expect(on.value, isTrue);
      await _tab(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.space);
      await tester.pump();
      expect(on.value, isFalse);
      AgentRegistry.find('switch').single.call('toggle');
      await tester.pump();
      expect(on.value, isTrue);
      cancel = true;
      await tester.tap(find.text('Wi-Fi'));
      await tester.pump();
      expect(on.value, isTrue, reason: 'canceled');
      expect(seen, [
        (true, SwitchChangeReason.press, ChangeSource.touch),
        (false, SwitchChangeReason.press, ChangeSource.keyboard),
        (true, SwitchChangeReason.imperative, ChangeSource.agent),
        (false, SwitchChangeReason.press, ChangeSource.touch),
      ]);
    });

    testWidgets('an override writes another state; a disabled switch offers no toggle to an agent', (tester) async {
      AgentRegistry.enabled = true;
      final off = signal(false);
      final seen = <bool>[];
      await pumpGlaze(
        tester,
        GlazeSwitch(
          defaultChecked: true,
          disabled: off,
          label: 'Wi-Fi',
          onCheckedChange: (next, d) {
            seen.add(next);
            d.override(true);
          },
        ),
      );
      await tester.tap(find.text('Wi-Fi'));
      await tester.pump();
      expect(seen, [false]);
      expect(tester.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled, Tristate.isTrue);
      off.value = true;
      await tester.pump();
      final target = AgentRegistry.find('switch').single;
      expect(target.canCall('toggle'), isFalse);
      expect(() => target.call('toggle'), throwsA(isA<AgentCallError>()));
    });
  });

  group('radio group', () {
    Widget group({
      Signal<String?>? value,
      GlazeChangeCallback<String?, RadioChangeReason>? onValueChange,
      Readable<bool>? bOff,
      String? defaultValue,
    }) => SizedBox(
      width: 240,
      child: GlazeRadioGroup<String>(
        items: [
          const GlazeRadio(value: 'a', label: 'Alpha'),
          GlazeRadio(value: 'b', label: 'Beta', disabled: bOff),
          const GlazeRadio(value: 'c', label: 'Gamma'),
        ],
        value: value,
        defaultValue: defaultValue,
        onValueChange: value == null
            ? onValueChange
            : (next, d) {
                onValueChange?.call(next, d);
                if (!d.canceled) value.value = next;
              },
        semanticLabel: 'Letters',
      ),
    );

    testWidgets('arrows ask with list-navigation, a press with item-press; an agent selects by label', (tester) async {
      AgentRegistry.enabled = true;
      final value = signal<String?>('a');
      final seen = <(String?, RadioChangeReason, ChangeSource)>[];
      await pumpGlaze(
        tester,
        group(value: value, bOff: Readable.constant(true), onValueChange: (n, d) => seen.add((n, d.reason, d.source))),
        size: const Size(280, 190),
      );
      await _tab(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(value.value, 'c', reason: 'Beta is disabled and skipped');
      await tester.tap(find.text('Alpha').last);
      await tester.pump();
      expect(value.value, 'a');
      final target = AgentRegistry.find('radio-group', label: 'Letters').single;
      target.call('select', {'label': 'Gamma'});
      await tester.pump();
      expect(value.value, 'c');
      expect(() => target.call('select', {'label': 'Beta'}), throwsA(isA<AgentCallError>()));
      expect(seen, [
        ('c', RadioChangeReason.listNavigation, ChangeSource.keyboard),
        ('a', RadioChangeReason.itemPress, ChangeSource.touch),
        ('c', RadioChangeReason.imperative, ChangeSource.agent),
      ]);
    });

    testWidgets('a cancel keeps the checked radio even when an arrow moved focus', (tester) async {
      final value = signal<String?>('a');
      await pumpGlaze(
        tester,
        group(value: value, onValueChange: (_, d) => d.cancel()),
        size: const Size(280, 190),
      );
      await _tab(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(value.value, 'a');
    });
  });

  group('input and textarea', () {
    testWidgets('typing reports input-change before the signal; cancel brings the text back; override replaces it', (
      tester,
    ) async {
      final text = signal('');
      final seen = <(String, InputChangeReason, ChangeSource)>[];
      var mode = 'allow';
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          onValueChange: (next, d) {
            // Before the write: the signal still holds the previous text.
            seen.add((next, d.reason, d.source));
            if (mode == 'cancel' && next.contains('x')) d.cancel();
            // A controlled app writes what it wants itself (here: upper case).
            if (!d.canceled) text.value = mode == 'override' ? next.toUpperCase() : next;
          },
        ),
        size: const Size(280, 80),
      );
      await _focus(tester, find.byType(EditableText));
      tester.testTextInput.enterText('ab');
      await tester.pump();
      expect(text.value, 'ab');
      mode = 'cancel';
      tester.testTextInput.enterText('abx');
      await tester.pump();
      expect(text.value, 'ab');
      expect(tester.state<EditableTextState>(find.byType(EditableText)).textEditingValue.text, 'ab');
      mode = 'override';
      tester.testTextInput.enterText('abc');
      await tester.pump();
      expect(text.value, 'ABC');
      expect(tester.state<EditableTextState>(find.byType(EditableText)).textEditingValue.text, 'ABC');
      expect(seen.map((e) => (e.$1, e.$2)), [
        ('ab', InputChangeReason.inputChange),
        ('abx', InputChangeReason.inputChange),
        ('abc', InputChangeReason.inputChange),
      ]);
      expect(seen.first.$3, ChangeSource.keyboard);
    });

    testWidgets('the clear button asks with clear-press; a cancel keeps the text', (tester) async {
      final text = signal('hello');
      final seen = <(String, InputChangeReason)>[];
      var cancel = true;
      await pumpGlaze(
        tester,
        GlazeInput(
          width: 240,
          value: text,
          clearable: true,
          onValueChange: writes(text, (next, d) {
            seen.add((next, d.reason));
            if (cancel) d.cancel();
          }),
        ),
        size: const Size(280, 80),
      );
      await tester.tap(find.bySemanticsLabel('Clear'));
      await tester.pump();
      expect(text.value, 'hello');
      cancel = false;
      await tester.tap(find.bySemanticsLabel('Clear'));
      await tester.pump();
      expect(text.value, '');
      expect(tester.state<EditableTextState>(find.byType(EditableText)).textEditingValue.text, '');
      expect(seen, [('', InputChangeReason.clearPress), ('', InputChangeReason.clearPress)]);
    });

    testWidgets('an agent sets and clears the text through the funnel, in an input and a textarea', (tester) async {
      AgentRegistry.enabled = true;
      final a = signal('');
      final b = signal('');
      final sources = <ChangeSource>[];
      await pumpGlaze(
        tester,
        Column(
          children: [
            GlazeInput(
              width: 240,
              value: a,
              semanticLabel: 'Name',
              onValueChange: writes(a, (_, d) => sources.add(d.source)),
            ),
            GlazeTextarea(
              width: 240,
              value: b,
              semanticLabel: 'Notes',
              onValueChange: writes(b, (_, d) => sources.add(d.source)),
            ),
          ],
        ),
        size: const Size(280, 160),
      );
      AgentRegistry.find('input', label: 'Name').single.call('setText', {'text': 'Ada'});
      AgentRegistry.find('textarea', label: 'Notes').single.call('setText', {'text': 'line\nline'});
      await tester.pump();
      expect((a.value, b.value), ('Ada', 'line\nline'));
      expect(find.text('Ada'), findsOneWidget);
      AgentRegistry.find('input', label: 'Name').single.call('clear');
      await tester.pump();
      expect(a.value, '');
      expect(sources, everyElement(ChangeSource.agent));
    });

    testWidgets('a textarea edit can be canceled', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        GlazeTextarea(width: 240, value: text, onValueChange: writes(text, (n, d) => n.length > 3 ? d.cancel() : null)),
        size: const Size(280, 100),
      );
      await _focus(tester, find.byType(EditableText));
      tester.testTextInput.enterText('abc');
      await tester.pump();
      tester.testTextInput.enterText('abcd');
      await tester.pump();
      expect(text.value, 'abc');
    });
  });

  group('token input', () {
    testWidgets('typing a separator is input-change, a paste is one paste change, remove press is remove-press', (
      tester,
    ) async {
      final tokens = signal(<String>[]);
      final seen = <(String, TokenInputChangeReason)>[];
      await pumpGlaze(
        tester,
        GlazeTokenInput<String>(
          value: tokens,
          semanticLabel: 'Tags',
          onValueChange: writes(tokens, (next, d) => seen.add((next.join('|'), d.reason))),
        ),
        size: const Size(280, 110),
      );
      await _focus(tester, find.byType(EditableText));
      tester.testTextInput.enterText('a');
      await tester.pump();
      tester.testTextInput.enterText('a,');
      await tester.pump();
      tester.testTextInput.enterText('b, c, d');
      await tester.pump();
      expect(tokens.value, ['a', 'b', 'c', 'd']);
      await tester.tap(find.bySemanticsLabel('Remove b'));
      await tester.pump();
      expect(tokens.value, ['a', 'c', 'd']);
      expect(seen, [
        ('a', TokenInputChangeReason.inputChange),
        ('a|b|c|d', TokenInputChangeReason.paste),
        ('a|c|d', TokenInputChangeReason.removePress),
      ]);
    });

    testWidgets('a cancel keeps the draft in the field; an agent adds and removes through the funnel', (tester) async {
      AgentRegistry.enabled = true;
      final tokens = signal(<String>[]);
      final text = signal('');
      var cancel = true;
      final sources = <ChangeSource>[];
      await pumpGlaze(
        tester,
        GlazeTokenInput<String>(
          value: tokens,
          inputValue: text,
          onInputValueChange: (v, _) => text.value = v,
          semanticLabel: 'Tags',
          onValueChange: writes(tokens, (_, d) {
            sources.add(d.source);
            if (cancel) d.cancel();
          }),
        ),
        size: const Size(280, 110),
      );
      await _focus(tester, find.byType(EditableText));
      tester.testTextInput.enterText('design');
      await tester.pump();
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(tokens.value, isEmpty);
      expect(text.value, 'design', reason: 'a canceled add keeps the draft');
      cancel = false;
      final target = AgentRegistry.find('token-input', label: 'Tags').single;
      target.call('add', {'text': 'flutter'});
      await tester.pump();
      expect(tokens.value, ['flutter']);
      target.call('remove', {'text': 'flutter'});
      await tester.pump();
      expect(tokens.value, isEmpty);
      expect(sources.skip(1), [ChangeSource.agent, ChangeSource.agent]);
    });
  });

  group('otp input', () {
    Future<void> type(WidgetTester tester, String text) async {
      tester.testTextInput.updateEditingValue(
        TextEditingValue(
          text: text,
          selection: TextSelection.collapsed(offset: text.length),
        ),
      );
      await tester.pump();
    }

    testWidgets('typing is input-change, a multi-character insertion is paste; the commit follows the write', (
      tester,
    ) async {
      final value = signal('');
      final changes = <(String, OtpChangeReason)>[];
      final commits = <(String, OtpChangeReason)>[];
      await pumpGlaze(
        tester,
        GlazeOtpInput(
          length: 4,
          value: value,
          onValueChange: writes(value, (n, d) => changes.add((n, d.reason))),
          onValueCommit: (v, d) => commits.add((v, d.reason)),
          semanticLabel: 'Code',
        ),
        size: const Size(360, 100),
      );
      await _focus(tester, find.byType(GlazeOtpInput));
      await type(tester, '1');
      expect(commits, isEmpty);
      // A multi-character insertion replaces the whole code (a paste).
      await type(tester, '12345');
      expect(value.value, '2345');
      expect(changes.last, ('2345', OtpChangeReason.paste));
      expect(commits, [('2345', OtpChangeReason.paste)]);
      expect(changes.first, ('1', OtpChangeReason.inputChange));
    });

    testWidgets('a cancel brings the code back and commits nothing; an agent sets a fitted code', (tester) async {
      AgentRegistry.enabled = true;
      final value = signal('');
      final commits = <(String, ChangeSource)>[];
      var cancel = true;
      await pumpGlaze(
        tester,
        GlazeOtpInput(
          length: 4,
          value: value,
          semanticLabel: 'Code',
          onValueChange: writes(value, (_, d) => cancel ? d.cancel() : null),
          onValueCommit: (v, d) => commits.add((v, d.source)),
        ),
        size: const Size(360, 100),
      );
      await _focus(tester, find.byType(GlazeOtpInput));
      await type(tester, '1');
      expect(value.value, '');
      cancel = false;
      AgentRegistry.find('otp-input', label: 'Code').single.call('setCode', {'code': '12-34 56'});
      await tester.pump();
      expect(value.value, '1234');
      expect(commits, [('1234', ChangeSource.agent)]);
    });
  });

  group('file input', () {
    const png = GlazeFile(name: 'a.png', size: 100, mimeType: 'image/png');
    const txt = GlazeFile(name: 'b.txt', size: 50, mimeType: 'text/plain');

    testWidgets('a pick is picker, a drop is drop, a row remove is remove-press, an agent removes by name', (
      tester,
    ) async {
      AgentRegistry.enabled = true;
      final files = signal(const <GlazeFile>[]);
      final seen = <(String, FileInputChangeReason)>[];
      await pumpGlaze(
        tester,
        GlazeFileInput(
          value: files,
          multiple: true,
          maxSize: 1000,
          semanticLabel: 'Attachments',
          onPick: () async => [png],
          onValueChange: writes(files, (next, d) => seen.add((next.map((f) => f.name).join(','), d.reason))),
        ),
        size: const Size(360, 320),
      );
      await tester.tap(find.bySemanticsLabel('Attachments'));
      await tester.pump();
      await tester.pump();
      expect(files.value, [png]);
      GlazeFileInput.add(
        files,
        [txt, const GlazeFile(name: 'big.bin', size: 5000)],
        rules: const GlazeFileRules(multiple: true, maxSize: 1000),
        onValueChange: writes(files, (next, d) => seen.add((next.map((f) => f.name).join(','), d.reason))),
      );
      await tester.pump();
      expect(files.value, [png, txt]);
      await tester.tap(find.bySemanticsLabel('Remove a.png'));
      await tester.pump();
      expect(files.value, [txt]);
      final target = AgentRegistry.find('file-input', label: 'Attachments').single;
      target.call('remove', {'name': 'b.txt'});
      await tester.pump();
      expect(files.value, isEmpty);
      expect(seen, [
        ('a.png', FileInputChangeReason.picker),
        ('a.png,b.txt', FileInputChangeReason.drop),
        ('b.txt', FileInputChangeReason.removePress),
        ('', FileInputChangeReason.imperative),
      ]);
    });

    testWidgets('a canceled pick leaves the list; rejected files never reach the callback', (tester) async {
      final files = signal(const <GlazeFile>[]);
      var asked = 0;
      List<GlazeFileRejection>? rejected;
      await pumpGlaze(
        tester,
        GlazeFileInput(
          value: files,
          maxSize: 10,
          onPick: () async => [png],
          onRejected: (r) => rejected = r,
          onValueChange: writes(files, (_, d) => asked++),
        ),
        size: const Size(360, 320),
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      await tester.pump();
      expect(asked, 0);
      expect(files.value, isEmpty);
      expect(rejected?.single.reasons, [GlazeFileRejectReason.fileTooLarge]);
    });
  });

  group('field', () {
    testWidgets('hands the control its validity as readables', (tester) async {
      final error = signal<String?>(null);
      late GlazeFieldControl wiring;
      await pumpGlaze(
        tester,
        GlazeField(
          label: 'Name',
          error: error,
          control: (context, c) {
            wiring = c;
            return GlazeInput(width: 200, focusNode: c.focusNode, invalid: c.invalid, semanticLabel: c.semanticLabel);
          },
        ),
        size: const Size(280, 140),
      );
      expect(wiring.valid.peek(), isTrue);
      expect(wiring.invalid.peek(), isFalse);
      error.value = 'Required';
      await tester.pump();
      expect(wiring.valid.peek(), isFalse);
      expect(wiring.invalid.peek(), isTrue);
      expect(wiring.semanticHint.peek(), 'Required');
    });
  });
}
