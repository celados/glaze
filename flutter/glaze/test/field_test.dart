import 'dart:ui' show Tristate;

import 'package:flutter/semantics.dart';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

EditableTextState _editable(WidgetTester tester) => tester.state<EditableTextState>(find.byType(EditableText));

Widget _box(Widget child) => SizedBox(width: 280, child: child);

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('label, description and error', (tester) async {
        await pumpGlaze(
          tester,
          _box(
            GlazeField.input(
              label: 'Port',
              required: true,
              description: 'The port the local proxy listens on (1-65535).',
              error: Readable.constant('Enter a number from 1 to 65535.'),
              defaultValue: '99999',
            ),
          ),
          mode: mode,
          size: const Size(320, 150),
        );
        await expectGolden(tester, 'field/error-${mode.name}');
      });

      testWidgets('label and description', (tester) async {
        await pumpGlaze(
          tester,
          _box(
            GlazeField.input(
              label: 'DNS server',
              description: 'Used when a rule does not name one.',
              defaultValue: '1.1.1.1',
            ),
          ),
          mode: mode,
          size: const Size(320, 130),
        );
        await expectGolden(tester, 'field/rest-${mode.name}');
      });

      testWidgets('disabled', (tester) async {
        await pumpGlaze(
          tester,
          _box(
            GlazeField.input(
              label: 'Subscription URL',
              description: 'Managed by your organization.',
              disabled: Readable.constant(true),
              defaultValue: 'https://example.com/sub',
            ),
          ),
          mode: mode,
          size: const Size(320, 130),
        );
        await expectGolden(tester, 'field/disabled-${mode.name}');
      });

      testWidgets('a group', (tester) async {
        await pumpGlaze(
          tester,
          _box(
            GlazeFieldGroup(
              children: [
                GlazeField.input(label: 'Name', placeholder: 'Hollis'),
                GlazeField.input(label: '服务器', description: '例如 hk.example.com', placeholder: '主机名'),
              ],
            ),
          ),
          mode: mode,
          size: const Size(320, 240),
        );
        await expectGolden(tester, 'field/group-${mode.name}');
      });
    });
  }

  group('wiring', () {
    testWidgets('a press on the label focuses the control', (tester) async {
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', defaultValue: '1')),
        size: const Size(320, 130),
      );
      expect(_editable(tester).widget.focusNode.hasFocus, isFalse);
      await tester.tap(find.text('Port'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('a label press keeps focus when the control already has it', (tester) async {
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', defaultValue: '1')),
        size: const Size(320, 130),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      await tester.tap(find.text('Port'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('a disabled field disables the control', (tester) async {
      final off = signal(true);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', disabled: off)),
        size: const Size(320, 130),
      );
      await tester.tap(find.text('Port'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isFalse);
      off.value = false;
      await tester.pump();
      await tester.tap(find.text('Port'));
      await tester.pump();
      expect(_editable(tester).widget.focusNode.hasFocus, isTrue);
    });

    testWidgets('a custom control receives the wiring', (tester) async {
      final error = signal<String?>('bad');
      GlazeFieldControl? seen;
      await pumpGlaze(
        tester,
        _box(
          GlazeField(
            label: 'Name',
            description: 'Shown publicly.',
            error: error,
            required: true,
            control: (context, c) {
              seen = c;
              return GlazeInput(focusNode: c.focusNode, invalid: c.invalid, disabled: c.disabled);
            },
          ),
        ),
        size: const Size(320, 150),
      );
      expect(seen!.semanticLabel, 'Name');
      expect(seen!.isRequired, isTrue);
      expect(seen!.invalid.peek(), isTrue);
      expect(seen!.disabled.peek(), isFalse);
      expect(seen!.semanticHint.peek(), 'Shown publicly. bad');
      error.value = null;
      await tester.pump();
      expect(seen!.invalid.peek(), isFalse);
      expect(seen!.semanticHint.peek(), 'Shown publicly.');
    });
  });

  group('error', () {
    testWidgets('it shows while set and goes when cleared', (tester) async {
      final error = signal<String?>(null);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', error: error)),
        size: const Size(320, 150),
      );
      expect(find.text('Must be 1-65535'), findsNothing);
      error.value = 'Must be 1-65535';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Must be 1-65535'), findsOneWidget);
      error.value = '';
      await tester.pump();
      expect(find.text('Must be 1-65535'), findsNothing);
    });

    testWidgets('it opens on the spring: shorter at first, then full height', (tester) async {
      final error = signal<String?>(null);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', error: error)),
        size: const Size(320, 150),
      );
      final before = tester.getSize(find.byType(GlazeField)).height;
      error.value = 'Must be 1-65535';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 40));
      final mid = tester.getSize(find.byType(GlazeField)).height;
      await tester.pump(const Duration(milliseconds: 400));
      final open = tester.getSize(find.byType(GlazeField)).height;
      expect(mid, greaterThan(before));
      expect(mid, lessThan(open));
    });

    testWidgets('reduced motion opens it at once', (tester) async {
      final error = signal<String?>(null);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', error: error)),
        size: const Size(320, 150),
        reducedMotion: true,
      );
      error.value = 'Must be 1-65535';
      await tester.pump();
      final open = tester.getSize(find.byType(GlazeField)).height;
      await tester.pump(const Duration(milliseconds: 400));
      expect(tester.getSize(find.byType(GlazeField)).height, open);
    });

    testWidgets('reserved lines keep the height while no error shows', (tester) async {
      final error = signal<String?>(null);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', error: error, reserveErrorLines: 1)),
        size: const Size(320, 150),
      );
      final before = tester.getSize(find.byType(GlazeField)).height;
      error.value = 'Must be 1-65535';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(tester.getSize(find.byType(GlazeField)).height, closeTo(before, 0.1));
    });

    testWidgets('showing an error marks the control invalid', (tester) async {
      final handle = tester.ensureSemantics();
      final error = signal<String?>(null);
      await pumpGlaze(
        tester,
        _box(GlazeField.input(label: 'Port', error: error)),
        size: const Size(320, 150),
      );
      SemanticsData data() => tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data().validationResult, SemanticsValidationResult.none);
      error.value = 'Must be 1-65535';
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(data().validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });
  });

  group('semantics', () {
    testWidgets('the label names the text field, the description and error describe it', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _box(
          GlazeField.input(
            label: 'Port',
            required: true,
            description: 'Where the proxy listens.',
            error: Readable.constant('Must be 1-65535'),
            defaultValue: '99999',
          ),
        ),
        size: const Size(320, 150),
      );
      final data = tester.getSemantics(find.byType(EditableText)).getSemanticsData();
      expect(data.flagsCollection.isTextField, isTrue);
      expect(data.label, 'Port');
      expect(data.hint, 'Where the proxy listens. Must be 1-65535');
      expect(data.flagsCollection.isRequired, Tristate.isTrue);
      // The error is also a live region, so a change is announced.
      final error = tester.getSemantics(find.text('Must be 1-65535'));
      expect(error.getSemanticsData().flagsCollection.isLiveRegion, isTrue);
      // The label and description are not separate stops: the control carries them.
      expect(find.bySemanticsLabel('Port'), findsOneWidget);
      handle.dispose();
    });
  });
}
