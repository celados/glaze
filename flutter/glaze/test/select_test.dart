import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(320, 300);

final _levels = <GlazeSelectEntry<String>>[
  const GlazeSelectItem(value: 'debug', label: 'Debug'),
  const GlazeSelectItem(value: 'info', label: 'Info'),
  GlazeSelectItem(value: 'warn', label: 'Warning', disabled: Readable.constant(true)),
  const GlazeSelectItem(value: 'error', label: 'Error'),
  const GlazeSelectItem(value: 'trace', label: 'Trace'),
];

final _grouped = <GlazeSelectEntry<String>>[
  const GlazeSelectGroup(
    label: 'Public',
    items: [
      GlazeSelectItem(value: 'cloudflare', label: 'Cloudflare'),
      GlazeSelectItem(value: 'google', label: 'Google'),
    ],
  ),
  const GlazeSelectSeparator(),
  GlazeSelectGroup(
    label: 'Private',
    items: [
      const GlazeSelectItem(value: 'quad9', label: 'Quad9'),
      GlazeSelectItem(value: 'nextdns', label: 'NextDNS', disabled: Readable.constant(true)),
    ],
  ),
];

Widget _scene(Widget select) => SizedBox(
  width: _size.width,
  height: _size.height,
  child: Overlay(
    initialEntries: [
      OverlayEntry(
        builder: (context) => Align(
          alignment: Alignment.topCenter,
          child: Padding(padding: const EdgeInsets.only(top: 16), child: select),
        ),
      ),
    ],
  ),
);

Widget _select({
  Signal<String?>? value,
  List<GlazeSelectEntry<String>>? items,
  Readable<bool>? disabled,
  ValueChanged<String>? onChange,
  double? width,
}) => _scene(
  GlazeSelect<String>(
    items: items ?? _levels,
    value: value,
    disabled: disabled,
    onValueChange: value == null
        ? (onChange == null ? null : (v, _) => onChange(v as String))
        : writes(value, onChange == null ? null : (v, _) => onChange(v as String)),
    width: width,
    placeholder: 'Log level',
    semanticLabel: 'Log level',
  ),
);

Future<void> _focusTrigger(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  await tester.pumpAndSettle();
}

Future<void> _openByClick(WidgetTester tester, String shown) async {
  await tester.tap(find.text(shown));
  await tester.pumpAndSettle();
}

Finder _opt(String label) => find.text(label);

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;

      testWidgets('closed with a value $m', (tester) async {
        await pumpGlaze(
          tester,
          _select(value: signal<String?>('info')),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'select/value-$m');
      });

      testWidgets('placeholder $m', (tester) async {
        await pumpGlaze(tester, _select(), mode: mode, size: _size);
        await expectGolden(tester, 'select/placeholder-$m');
      });

      testWidgets('disabled $m', (tester) async {
        await pumpGlaze(
          tester,
          _select(value: signal<String?>('info'), disabled: Readable.constant(true)),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'select/disabled-$m');
      });

      testWidgets('open $m', (tester) async {
        await pumpGlaze(
          tester,
          _select(value: signal<String?>('info')),
          mode: mode,
          size: _size,
        );
        await _openByClick(tester, 'Info');
        await expectGolden(tester, 'select/open-$m');
      });

      testWidgets('open with groups $m', (tester) async {
        await pumpGlaze(
          tester,
          _select(value: signal<String?>('google'), items: _grouped),
          mode: mode,
          size: _size,
        );
        await _openByClick(tester, 'Google');
        await expectGolden(tester, 'select/groups-$m');
      });
    }
  });

  group('behavior', () {
    for (final key in [LogicalKeyboardKey.enter, LogicalKeyboardKey.space, LogicalKeyboardKey.arrowDown]) {
      testWidgets('${key.keyLabel} opens the list on the chosen row', (tester) async {
        await pumpGlaze(tester, _select(value: signal<String?>('error')), size: _size);
        await _focusTrigger(tester);
        expect(_opt('Debug'), findsNothing);
        await tester.sendKeyEvent(key);
        await tester.pumpAndSettle();
        expect(_opt('Debug'), findsOneWidget);
        final focused = FocusManager.instance.primaryFocus!;
        expect(focused.debugLabel, contains('Error'));
      });
    }

    testWidgets('arrows move focus past disabled rows and Enter chooses', (tester) async {
      final value = signal<String?>('info');
      final log = <String>[];
      await pumpGlaze(
        tester,
        _select(value: value, onChange: log.add),
        size: _size,
      );
      await _focusTrigger(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      // Warning is disabled: the next row is Error.
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('Error'));
      expect(value.value, 'info', reason: 'moving does not choose');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(value.value, 'error');
      expect(log, ['error']);
      expect(_opt('Debug'), findsNothing, reason: 'closed');
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('trigger'));
    });

    testWidgets('Home, End and typeahead move in the open list', (tester) async {
      await pumpGlaze(tester, _select(value: signal<String?>('info')), size: _size);
      await _focusTrigger(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pump();
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('Trace'));
      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pump();
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('Debug'));
      await tester.sendKeyEvent(LogicalKeyboardKey.keyE);
      await tester.pump();
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('Error'));
    });

    testWidgets('a click chooses, writes the signal and closes', (tester) async {
      final value = signal<String?>(null);
      final log = <String>[];
      await pumpGlaze(
        tester,
        _select(value: value, onChange: log.add),
        size: _size,
      );
      await _openByClick(tester, 'Log level');
      await tester.tap(_opt('Trace'));
      await tester.pumpAndSettle();
      expect(value.value, 'trace');
      expect(log, ['trace']);
      expect(_opt('Debug'), findsNothing);
      expect(_opt('Trace'), findsOneWidget, reason: 'the trigger shows it');
    });

    testWidgets('picking the chosen row again closes without a change', (tester) async {
      final log = <String>[];
      await pumpGlaze(
        tester,
        _select(value: signal<String?>('info'), onChange: log.add),
        size: _size,
      );
      await _openByClick(tester, 'Info');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(log, isEmpty);
      expect(_opt('Debug'), findsNothing);
    });

    testWidgets('a disabled row does nothing', (tester) async {
      final value = signal<String?>('info');
      await pumpGlaze(tester, _select(value: value), size: _size);
      await _openByClick(tester, 'Info');
      await tester.tap(_opt('Warning'));
      await tester.pumpAndSettle();
      expect(value.value, 'info');
      expect(_opt('Debug'), findsOneWidget, reason: 'still open');
    });

    testWidgets('Escape closes without choosing and focus returns', (tester) async {
      final value = signal<String?>('info');
      await pumpGlaze(tester, _select(value: value), size: _size);
      await _focusTrigger(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(_opt('Debug'), findsNothing);
      expect(value.value, 'info');
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('trigger'));
    });

    testWidgets('a press outside closes', (tester) async {
      final value = signal<String?>('info');
      await pumpGlaze(tester, _select(value: value), size: _size);
      await _openByClick(tester, 'Info');
      expect(_opt('Debug'), findsOneWidget);
      await tester.tapAt(const Offset(10, 280));
      await tester.pumpAndSettle();
      expect(_opt('Debug'), findsNothing);
      expect(value.value, 'info');
    });

    testWidgets('a click on the open trigger closes it', (tester) async {
      await pumpGlaze(tester, _select(value: signal<String?>('info')), size: _size);
      await _openByClick(tester, 'Info');
      await tester.tapAt(tester.getTopLeft(find.byType(GlazeSelect<String>)) + const Offset(20, 15));
      await tester.pumpAndSettle();
      expect(_opt('Debug'), findsNothing);
    });

    testWidgets('typing on the closed trigger chooses the next match, skipping disabled', (tester) async {
      final value = signal<String?>('debug');
      final log = <String>[];
      await pumpGlaze(
        tester,
        _select(value: value, onChange: log.add),
        size: _size,
      );
      await _focusTrigger(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyW);
      await tester.pump(const Duration(milliseconds: 600));
      expect(value.value, 'debug', reason: 'Warning is disabled');
      await tester.sendKeyEvent(LogicalKeyboardKey.keyE);
      await tester.pump();
      expect(value.value, 'error');
      expect(log, ['error']);
      expect(_opt('Debug'), findsNothing, reason: 'never opened');
      await tester.pump(const Duration(seconds: 1));
    });

    testWidgets('keeps its own value when none is given', (tester) async {
      await pumpGlaze(tester, _select(), size: _size);
      expect(_opt('Log level'), findsOneWidget);
      await _openByClick(tester, 'Log level');
      await tester.tap(_opt('Info'));
      await tester.pumpAndSettle();
      expect(_opt('Info'), findsOneWidget);
      expect(_opt('Log level'), findsNothing);
    });

    testWidgets('an outside write updates the label; a parent rebuild keeps the state', (tester) async {
      final value = signal<String?>('debug');
      final log = <String>[];
      late StateSetter rebuild;
      await pumpGlaze(
        tester,
        StatefulBuilder(
          builder: (context, set) {
            rebuild = set;
            return _select(value: value, onChange: log.add, items: [..._levels]);
          },
        ),
        size: _size,
      );
      expect(_opt('Debug'), findsOneWidget);
      value.value = 'error';
      await tester.pump();
      expect(_opt('Error'), findsOneWidget);
      expect(log, isEmpty, reason: 'onChange is for the user');
      await _openByClick(tester, 'Error');
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      rebuild(() {});
      await tester.pump();
      expect(_opt('Debug'), findsOneWidget, reason: 'still open');
      expect(FocusManager.instance.primaryFocus!.debugLabel, contains('Trace'), reason: 'focus kept');
    });

    testWidgets('a long list scrolls and keeps the focused row in view', (tester) async {
      final items = <GlazeSelectEntry<int>>[for (var i = 0; i < 40; i++) GlazeSelectItem(value: i, label: 'Option $i')];
      final value = signal<int?>(null);
      await pumpGlaze(
        tester,
        _scene(GlazeSelect<int>(items: items, value: value, onValueChange: writes(value), placeholder: 'Pick')),
        size: _size,
      );
      await _openByClick(tester, 'Pick');
      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pumpAndSettle();
      expect(_opt('Option 39'), findsOneWidget);
      final bottom = tester.getBottomLeft(_opt('Option 39')).dy;
      expect(bottom, lessThanOrEqualTo(_size.height * 2), reason: 'the harness draws at 2x');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(value.value, 39);
    });

    testWidgets('a disabled select takes no focus or press', (tester) async {
      await pumpGlaze(
        tester,
        _select(value: signal<String?>('info'), disabled: Readable.constant(true)),
        size: _size,
      );
      await tester.tap(_opt('Info'));
      await tester.pumpAndSettle();
      expect(_opt('Debug'), findsNothing);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pumpAndSettle();
      expect(_opt('Debug'), findsNothing);
    });

    testWidgets('a fixed width pins the trigger', (tester) async {
      await pumpGlaze(tester, _select(value: signal<String?>('info'), width: 240), size: _size);
      expect(tester.getSize(find.byType(GlazeSelect<String>)).width, 240);
    });

    testWidgets('a tight parent does not stretch the trigger', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(width: 240, height: 220, child: _select(value: signal<String?>('info'))),
        size: _size,
      );
      final control = GlazeThemeData.light().size.control;
      expect(tester.getSize(find.byType(RawPopup)).height, control);
      expect(tester.getSize(find.byType(RawPopup)).width, 160);
    });

    testWidgets('the trigger hugs the widest label, at least 160', (tester) async {
      await pumpGlaze(tester, _select(value: signal<String?>('info')), size: _size);
      expect(tester.getSize(find.byType(GlazeSelect<String>)).width, 160);
    });

    testWidgets('a long label widens the trigger', (tester) async {
      final long = <GlazeSelectEntry<String>>[
        const GlazeSelectItem(value: 'a', label: 'A very long option label that is wider than the minimum'),
      ];
      await pumpGlaze(
        tester,
        _select(value: signal<String?>('a'), items: long),
        size: _size,
      );
      expect(tester.getSize(find.byType(GlazeSelect<String>)).width, greaterThan(300));
    });
  });

  group('semantics', () {
    testWidgets('the trigger is a button with its state and value; options are selected', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(tester, _select(value: signal<String?>('info')), size: _size);
      var node = tester.getSemantics(find.byType(GlazePressable));
      expect(node.label, 'Log level');
      expect(node.value, 'Info');
      expect(node.flagsCollection.isButton, isTrue);
      expect(node.flagsCollection.isExpanded, ui.Tristate.isFalse);
      await _openByClick(tester, 'Info');
      node = tester.getSemantics(find.byType(GlazePressable).first);
      expect(node.flagsCollection.isExpanded, ui.Tristate.isTrue);
      final option = tester.getSemantics(find.descendant(of: find.byType(Overlay), matching: find.text('Info')).last);
      expect(option.flagsCollection.isSelected, ui.Tristate.isTrue);
      handle.dispose();
    });
  });
}
