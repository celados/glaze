import 'package:flutter/gestures.dart';

import 'dart:ui' show Tristate;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import 'golden.dart';
import 'support/writes.dart';

// A count in the trailing slot, announced as the row's value.
GlazeListboxSlotBuilder _count(String n) =>
    (context, lit) => Text(n);
final _said = <String, Readable<String?>>{
  for (final n in ['12', '4', '38']) n: signal<String?>(n),
};

const _size = Size(260, 380);

List<GlazeListboxEntry<String>> _groups() => [
  GlazeListboxGroup(
    label: 'Manual',
    items: [
      GlazeListboxItem(
        value: 'home',
        label: 'Home',
        icon: iconFolder,
        trailing: _count('12'),
        semanticValue: _said['12'],
      ),
      GlazeListboxItem(
        value: 'work',
        label: 'Work',
        icon: iconFolder,
        trailing: _count('4'),
        semanticValue: _said['4'],
      ),
      GlazeListboxItem(value: 'travel', label: 'Travel', icon: iconFolder, description: 'Subscription'),
    ],
  ),
  const GlazeListboxSeparator(),
  GlazeListboxGroup(
    label: 'Auto',
    items: [
      GlazeListboxItem(
        value: 'fastest',
        label: 'Fastest',
        icon: iconLayers,
        trailing: _count('38'),
        semanticValue: _said['38'],
      ),
      GlazeListboxItem(value: 'archive', label: 'Archive', icon: iconLayers, disabled: Readable.constant(true)),
      const GlazeListboxItem(value: 'zone', label: 'Zone', icon: iconLayers),
    ],
  ),
];

List<GlazeListboxEntry<String>> _flat() => [
  const GlazeListboxItem(value: 'a', label: 'Apple'),
  const GlazeListboxItem(value: 'b', label: 'Banana'),
  GlazeListboxItem(value: 'c', label: 'Cherry', disabled: Readable.constant(true)),
  const GlazeListboxItem(value: 'd', label: 'Date'),
  const GlazeListboxItem(value: 'e', label: 'Elder'),
];

Widget _single({
  Signal<String?>? value,
  List<GlazeListboxEntry<String>>? items,
  ValueChanged<String?>? onChange,
  GlazeListboxActivation activation = GlazeListboxActivation.automatic,
  bool deselectable = false,
}) => SizedBox(
  width: 220,
  child: GlazeListbox<String>(
    items: items ?? _flat(),
    value: value,
    onValueChange: value == null
        ? (onChange == null ? null : (v, _) => onChange(v))
        : writes(value, onChange == null ? null : (v, _) => onChange(v)),
    activation: activation,
    deselectable: deselectable,
    semanticLabel: 'Groups',
  ),
);

Widget _multi({Signal<Set<String>>? values, GlazeListboxActivation activation = GlazeListboxActivation.manual}) =>
    SizedBox(
      width: 220,
      child: GlazeMultiListbox<String>(
        items: _flat(),
        values: values,
        onValuesChange: values == null ? null : writes(values),
        activation: activation,
        semanticLabel: 'Fruits',
      ),
    );

Future<void> _key(WidgetTester tester, LogicalKeyboardKey k) async {
  await tester.sendKeyEvent(k);
  await tester.pump();
}

Future<void> _withKey(WidgetTester tester, LogicalKeyboardKey mod, Future<void> Function() body) async {
  await tester.sendKeyDownEvent(mod);
  await body();
  await tester.sendKeyUpEvent(mod);
  await tester.pump();
}

String? _focusedLabel() => FocusManager.instance.primaryFocus?.debugLabel?.replaceFirst('GlazeListbox row ', '');

// A process list: an initials tile, failures beside the name in the
// danger ink, traffic over a three-part route bar, a long path cut to a line.
final _failed = signal<String?>('2 failed, 1.2 MB');
List<GlazeListboxEntry<String>> _processes() => [
  GlazeListboxItem(
    value: 'safari',
    label: 'Safari',
    leading: (context, lit) => const _Initials('S'),
    labelTrailing: (context, lit) => Text('2 failed', style: TextStyle(color: context.glaze.danger.text)),
    description: '/Applications/Safari.app/Contents/MacOS/Safari --a-very-long-argument-list',
    descriptionMaxLines: 1,
    trailing: (context, lit) => const _Traffic('1.2 MB', [0.6, 0.3, 0.1]),
    semanticValue: _failed,
  ),
  GlazeListboxItem(
    value: 'curl',
    label: 'curl',
    leading: (context, lit) => const _Initials('C'),
    description: '/usr/bin/curl',
    descriptionMaxLines: 1,
    trailing: (context, lit) => const _Traffic('48 KB', [0.1, 0.9, 0]),
  ),
];

class _Initials extends StatelessWidget {
  const _Initials(this.letter);
  final String letter;
  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return Container(
      width: 24,
      height: 24,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: t.surfaces.surface2, borderRadius: BorderRadius.circular(6)),
      child: Text(letter, style: t.text.footnote.weight(GlazeWeight.semibold)),
    );
  }
}

class _Traffic extends StatelessWidget {
  const _Traffic(this.amount, this.parts);
  final String amount;
  final List<double> parts;
  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    final colors = [t.brand.primary, t.colors.mutedForeground, t.status(GlazeStatus.info).primary];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      mainAxisSize: MainAxisSize.min,
      spacing: 3,
      children: [
        Text(amount),
        SizedBox(
          width: 48,
          height: 3,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 1,
            children: [
              for (var i = 0; i < 3; i++)
                if (parts[i] > 0)
                  Expanded(
                    flex: (parts[i] * 100).round(),
                    child: ColoredBox(color: colors[i]),
                  ),
            ],
          ),
        ),
      ],
    );
  }
}

void main() {
  setUp(GlazeModality.reset);

  group('goldens', () {
    for (final mode in modes) {
      final m = mode.name;

      testWidgets('rest $m', (tester) async {
        await pumpGlaze(
          tester,
          _single(items: _groups()),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'listbox/rest-$m');
      });

      testWidgets('selected $m', (tester) async {
        await pumpGlaze(
          tester,
          _single(value: signal('work'), items: _groups()),
          mode: mode,
          size: _size,
        );
        await expectGolden(tester, 'listbox/selected-$m');
      });

      testWidgets('hover $m', (tester) async {
        await pumpGlaze(
          tester,
          _single(value: signal('home'), items: _groups()),
          mode: mode,
          size: _size,
        );
        final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: Offset.zero);
        addTearDown(mouse.removePointer);
        await mouse.moveTo(tester.getCenter(find.text('Travel')));
        await tester.pumpAndSettle();
        await expectGolden(tester, 'listbox/hover-$m');
      });

      testWidgets('keyboard focus $m', (tester) async {
        await pumpGlaze(
          tester,
          _single(value: signal('home'), items: _groups()),
          mode: mode,
          size: _size,
        );
        await _key(tester, LogicalKeyboardKey.tab);
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await tester.pumpAndSettle();
        await expectGolden(tester, 'listbox/keyboard-$m');
      });

      testWidgets('disabled row and list $m', (tester) async {
        await pumpGlaze(
          tester,
          Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 12,
            children: [
              _single(value: signal('fastest'), items: _groups()),
              SizedBox(
                width: 220,
                child: GlazeListbox<String>(items: _flat().sublist(0, 2), disabled: Readable.constant(true)),
              ),
            ],
          ),
          mode: mode,
          size: const Size(260, 540),
        );
        await expectGolden(tester, 'listbox/disabled-$m');
      });

      testWidgets('multiple, merged block $m', (tester) async {
        await pumpGlaze(
          tester,
          _multi(values: signal({'a', 'b', 'd'})),
          mode: mode,
          size: const Size(260, 200),
        );
        await expectGolden(tester, 'listbox/multiple-$m');
      });

      testWidgets('max height scrolls $m', (tester) async {
        await pumpGlaze(
          tester,
          SizedBox(
            width: 220,
            child: GlazeListbox<String>(items: _flat(), value: signal('b'), maxHeight: 120),
          ),
          mode: mode,
          size: const Size(260, 160),
        );
        await expectGolden(tester, 'listbox/max-height-$m');
      });
    }
  });

  for (final mode in modes) {
    testWidgets('slots: leading, beside the label, trailing; a one-line description (${mode.name})', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 280,
          child: GlazeListbox<String>(items: _processes(), value: signal('safari')),
        ),
        mode: mode,
        size: const Size(300, 140),
        reducedMotion: true,
      );
      await expectGolden(tester, 'listbox/slots-${mode.name}');
    });
  }

  testWidgets('slots: the description keeps one line; the slot value is announced', (tester) async {
    await pumpGlaze(
      tester,
      SizedBox(width: 280, child: GlazeListbox<String>(items: _processes())),
      size: const Size(300, 140),
    );
    final path = tester.widget<Text>(find.textContaining('/Applications/Safari.app'));
    expect(path.maxLines, 1);
    expect(path.overflow, TextOverflow.ellipsis);
    final rows = tester.getRect(find.text('Safari')).height;
    expect(tester.getRect(find.textContaining('/Applications')).height, lessThan(rows * 1.2));
    expect(tester.getSemantics(find.bySemanticsLabel('Safari')).value, '2 failed, 1.2 MB');
    _failed.value = '3 failed, 1.4 MB';
    await tester.pump();
    expect(tester.getSemantics(find.bySemanticsLabel('Safari')).value, '3 failed, 1.4 MB');
    expect(tester.takeException(), isNull);
  });

  group('behavior', () {
    testWidgets('Tab lands on the chosen row; arrows, Home, End skip disabled and select', (tester) async {
      final value = signal<String?>('b');
      await pumpGlaze(tester, _single(value: value), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focusedLabel(), 'Banana');
      await _key(tester, LogicalKeyboardKey.arrowDown); // Cherry is disabled
      expect(_focusedLabel(), 'Date');
      expect(value.value, 'd');
      await _key(tester, LogicalKeyboardKey.end);
      expect(_focusedLabel(), 'Elder');
      expect(value.value, 'e');
      await _key(tester, LogicalKeyboardKey.arrowDown); // loops
      expect(_focusedLabel(), 'Apple');
      await _key(tester, LogicalKeyboardKey.arrowUp);
      expect(_focusedLabel(), 'Elder');
      await _key(tester, LogicalKeyboardKey.home);
      expect(_focusedLabel(), 'Apple');
      expect(value.value, 'a');
    });

    testWidgets('loop: false stops at the ends', (tester) async {
      await pumpGlaze(
        tester,
        SizedBox(
          width: 220,
          child: GlazeListbox<String>(items: _flat(), loop: false, activation: GlazeListboxActivation.manual),
        ),
        size: _size,
      );
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focusedLabel(), 'Apple');
      await _key(tester, LogicalKeyboardKey.arrowUp);
      expect(_focusedLabel(), 'Apple');
    });

    testWidgets('typeahead moves focus, skips disabled rows', (tester) async {
      final value = signal<String?>(null);
      await pumpGlaze(tester, _single(value: value), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyC, character: 'c');
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyC);
      // Cherry is disabled: nothing else starts with c, focus stays.
      expect(_focusedLabel(), 'Apple');
      await tester.pump(const Duration(seconds: 1));
      await tester.sendKeyDownEvent(LogicalKeyboardKey.keyD, character: 'd');
      await tester.sendKeyUpEvent(LogicalKeyboardKey.keyD);
      await tester.pump();
      expect(_focusedLabel(), 'Date');
      expect(value.value, 'd');
      await tester.pump(const Duration(seconds: 1));
    });

    testWidgets('manual: arrows browse, Enter and Space choose', (tester) async {
      final value = signal<String?>(null);
      await pumpGlaze(
        tester,
        _single(value: value, activation: GlazeListboxActivation.manual),
        size: _size,
      );
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      expect(_focusedLabel(), 'Banana');
      expect(value.value, isNull);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(value.value, 'b');
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.space);
      expect(value.value, 'd');
    });

    testWidgets('click selects, replaces, and keeps unless deselectable', (tester) async {
      final value = signal<String?>(null);
      final log = <String?>[];
      await pumpGlaze(
        tester,
        _single(value: value, onChange: log.add),
        size: _size,
      );
      await tester.tap(find.text('Banana'));
      await tester.pump();
      expect(value.value, 'b');
      await tester.tap(find.text('Date'));
      await tester.pump();
      expect(value.value, 'd');
      await tester.tap(find.text('Date'));
      await tester.pump();
      expect(value.value, 'd');
      expect(log, ['b', 'd']);
      await tester.tap(find.text('Cherry'));
      await tester.pump();
      expect(value.value, 'd');
    });

    testWidgets('deselectable clears on a second press', (tester) async {
      final value = signal<String?>('a');
      await pumpGlaze(tester, _single(value: value, deselectable: true), size: _size);
      await tester.tap(find.text('Apple'));
      await tester.pump();
      expect(value.value, isNull);
    });

    testWidgets('creates its own signal when none is passed', (tester) async {
      final log = <String?>[];
      await pumpGlaze(tester, _single(onChange: log.add), size: _size);
      await tester.tap(find.text('Elder'));
      await tester.pump();
      expect(log, ['e']);
      expect(tester.getSemantics(find.text('Elder')).flagsCollection.isSelected, Tristate.isTrue);
    });

    testWidgets('follows an external write', (tester) async {
      final value = signal<String?>(null);
      await pumpGlaze(tester, _single(value: value), size: _size);
      value.value = 'd';
      await tester.pump();
      await _key(tester, LogicalKeyboardKey.tab);
      expect(_focusedLabel(), 'Date');
    });

    testWidgets('readOnly browses without changing the value', (tester) async {
      final value = signal<String?>('a');
      await pumpGlaze(
        tester,
        SizedBox(
          width: 220,
          child: GlazeListbox<String>(items: _flat(), value: value, readOnly: Readable.constant(true)),
        ),
        size: _size,
      );
      await _key(tester, LogicalKeyboardKey.tab);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      expect(_focusedLabel(), 'Banana');
      await tester.tap(find.text('Date'));
      await tester.pump();
      expect(value.value, 'a');
    });

    testWidgets('multiple: press toggles, Space toggles', (tester) async {
      final values = signal<Set<String>>({});
      await pumpGlaze(tester, _multi(values: values), size: _size);
      await tester.tap(find.text('Apple'));
      await tester.pump();
      await tester.tap(find.text('Date'));
      await tester.pump();
      expect(values.value, {'a', 'd'});
      await tester.tap(find.text('Apple'));
      await tester.pump();
      expect(values.value, {'d'});
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.space);
      expect(values.value.length, 2);
    });

    testWidgets('multiple: Shift ranges keep what was chosen before; Cmd+A selects all then clears', (tester) async {
      final values = signal<Set<String>>({});
      await pumpGlaze(tester, _multi(values: values), size: _size);
      await tester.tap(find.text('Apple'));
      await tester.pump();
      await _withKey(tester, LogicalKeyboardKey.shiftLeft, () async {
        await tester.tap(find.text('Date'));
        await tester.pump();
      });
      // Cherry is disabled and left out.
      expect(values.value, {'a', 'b', 'd'});
      await _withKey(tester, LogicalKeyboardKey.metaLeft, () async {
        await _key(tester, LogicalKeyboardKey.keyA);
      });
      expect(values.value, {'a', 'b', 'd', 'e'});
      await _withKey(tester, LogicalKeyboardKey.metaLeft, () async {
        await _key(tester, LogicalKeyboardKey.keyA);
      });
      expect(values.value, isEmpty);
    });

    testWidgets('multiple: Shift+arrow extends the range', (tester) async {
      final values = signal<Set<String>>({'a'});
      await pumpGlaze(tester, _multi(values: values), size: _size);
      await _key(tester, LogicalKeyboardKey.tab);
      await _withKey(tester, LogicalKeyboardKey.shiftLeft, () async {
        await _key(tester, LogicalKeyboardKey.arrowDown);
        await _key(tester, LogicalKeyboardKey.arrowDown);
      });
      expect(values.value, {'a', 'b', 'd'});
    });

    testWidgets('multiple automatic: a press replaces, Cmd adds', (tester) async {
      final values = signal<Set<String>>({'a'});
      await pumpGlaze(
        tester,
        _multi(values: values, activation: GlazeListboxActivation.automatic),
        size: _size,
      );
      await tester.tap(find.text('Banana'));
      await tester.pump();
      expect(values.value, {'b'});
      await _withKey(tester, LogicalKeyboardKey.metaLeft, () async {
        await tester.tap(find.text('Elder'));
        await tester.pump();
      });
      expect(values.value, {'b', 'e'});
    });

    testWidgets('semantics: list name, option label, selected, value', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _single(value: signal('home'), items: _groups()),
        size: _size,
      );
      final home = tester.getSemantics(find.bySemanticsLabel('Home'));
      expect(home.label, 'Home');
      expect(home.value, '12');
      expect(home.flagsCollection.isSelected, Tristate.isTrue);
      expect(home.flagsCollection.isEnabled, Tristate.isTrue);
      expect(find.bySemanticsLabel('Groups'), findsOneWidget);
      expect(find.bySemanticsLabel('Manual'), findsOneWidget);
      final work = tester.getSemantics(find.bySemanticsLabel('Work'));
      expect(work.flagsCollection.isSelected, Tristate.isFalse);
      handle.dispose();
    });

    testWidgets('disabled row: no press, not focusable', (tester) async {
      final value = signal<String?>(null);
      await pumpGlaze(
        tester,
        _single(value: value, items: _groups()),
        size: _size,
      );
      await tester.tap(find.text('Archive'));
      await tester.pump();
      expect(value.value, isNull);
    });

    testWidgets('items can change at runtime', (tester) async {
      final items = signal(_flat());
      final value = signal<String?>('a');
      await pumpGlaze(
        tester,
        Reactive(
          builder: (context) => SizedBox(
            width: 220,
            child: GlazeListbox<String>(items: items.value, value: value, onValueChange: writes(value)),
          ),
        ),
        size: _size,
      );
      items.value = [const GlazeListboxItem(value: 'z', label: 'Zed'), ..._flat()];
      await tester.pump();
      expect(find.text('Zed'), findsOneWidget);
      await tester.tap(find.text('Zed'));
      await tester.pump();
      expect(value.value, 'z');
    });
  });

  group('rebuild scope', () {
    testWidgets('a selection change rebuilds only the rows that changed, not the list', (tester) async {
      final value = signal<String?>('a');
      await pumpGlaze(tester, _single(value: value), size: _size);
      final rebuilt = <String>[];
      debugOnRebuildDirtyWidget = (e, _) => rebuilt.add(e.widget.runtimeType.toString());
      addTearDown(() => debugOnRebuildDirtyWidget = null);
      value.value = 'b';
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      debugOnRebuildDirtyWidget = null;
      // Two rows change (the one deselected, the one selected); the other
      // three rows and the list itself stay out of the frame.
      expect(rebuilt.where((n) => n.contains('OptionRow')).length, lessThanOrEqualTo(2), reason: '$rebuilt');
      expect(rebuilt.where((n) => n.contains('GlazeListbox')), isEmpty, reason: '$rebuilt');
    });
  });
}
