// State params take a Signal (two-way) or a plain Readable (controlled): the
// user's change asks the callback, the component never writes, shows what the
// readable says, and follows the app's own source once it updates it. Each
// test keeps its state in `source` and hands the component a `computed` of
// it, a read-only Readable.
import 'dart:ui' show CheckedState, Tristate;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:glaze/patterns.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
}

Future<void> _tap(WidgetTester tester, Finder f) async {
  await tester.tap(f);
  await _settle(tester);
}

Future<void> _scene(WidgetTester tester, Widget child, {Size size = const Size(320, 300)}) => pumpGlaze(
  tester,
  SizedBox(key: UniqueKey(), width: size.width, height: size.height, child: child),
  size: size,
);

void main() {
  group('GlazeMenuRadioGroup<T> with a typed callback (T is reified)', () {
    Widget menu(List<GlazeMenuEntry> items) => Align(
      alignment: Alignment.topCenter,
      child: GlazeMenu(
        items: items,
        trigger: (context, t) => GlazeButton(label: 'Profiles', focusNode: t.focusNode, onPressed: t.toggle),
      ),
    );

    testWidgets('String? written in the callback: the callback is called with the typed value, then the app writes', (
      tester,
    ) async {
      final value = signal<String?>('a');
      final asked = <(String?, MenuItemChangeReason)>[];
      await _scene(
        tester,
        menu([
          GlazeMenuRadioGroup<String?>(
            value: value,
            onValueChange: (String? id, d) {
              asked.add((id, d.reason));
              value.value = id;
            },
            options: const [
              GlazeMenuRadioOption(value: 'a', label: 'Alpha'),
              GlazeMenuRadioOption(value: 'b', label: 'Beta'),
              GlazeMenuRadioOption(value: null, label: 'None'),
            ],
          ),
        ]),
      );
      await _tap(tester, find.text('Profiles'));
      await _tap(tester, find.text('Beta').last);
      expect(asked, [('b', MenuItemChangeReason.itemPress)]);
      expect(value.value, 'b');
      await _tap(tester, find.text('None'));
      expect(asked.last, (null, MenuItemChangeReason.itemPress));
      expect(value.value, isNull);
    });

    testWidgets('int with a read-only Readable: asked, not written, followed once the app writes', (tester) async {
      final source = signal<int>(1);
      final shown = computed(() => source.value);
      final asked = <int>[];
      await _scene(
        tester,
        menu([
          GlazeMenuRadioGroup<int>(
            value: shown,
            onValueChange: (int next, d) => asked.add(next),
            options: const [
              GlazeMenuRadioOption(value: 1, label: 'One'),
              GlazeMenuRadioOption(value: 2, label: 'Two'),
            ],
          ),
        ]),
      );
      await _tap(tester, find.text('Profiles'));
      Finder checked(String label) => find.bySemanticsLabel(label);
      await _tap(tester, find.text('Two'));
      expect(asked, [2]);
      expect(source.value, 1);
      expect(tester.getSemantics(checked('One')).flagsCollection.isChecked, CheckedState.isTrue);
      source.value = 2;
      await _settle(tester);
      expect(tester.getSemantics(checked('Two')).flagsCollection.isChecked, CheckedState.isTrue);
    });

    testWidgets('a read-only checkbox row asks and waits for the app', (tester) async {
      final source = signal(false);
      final asked = <bool>[];
      await _scene(
        tester,
        menu([
          GlazeMenuCheckboxItem(
            label: 'Notify',
            checked: computed(() => source.value),
            onCheckedChange: (next, d) => asked.add(next),
          ),
        ]),
      );
      await _tap(tester, find.text('Profiles'));
      await _tap(tester, find.text('Notify'));
      expect(asked, [true]);
      expect(source.value, false);
      expect(tester.getSemantics(find.bySemanticsLabel('Notify')).flagsCollection.isChecked, CheckedState.isFalse);
      source.value = true;
      await _settle(tester);
      expect(tester.getSemantics(find.bySemanticsLabel('Notify')).flagsCollection.isChecked, CheckedState.isTrue);
    });
  });

  group('a read-only Readable asks and shows the app\'s source', () {
    void semanticsTest(String name, Future<void> Function(WidgetTester tester) body) =>
        testWidgets(name, (tester) async {
          final handle = tester.ensureSemantics();
          try {
            await body(tester);
          } finally {
            handle.dispose();
          }
        });

    semanticsTest('GlazeRadioGroup', (tester) async {
      final source = signal<String?>('a');
      final asked = <(String, RadioChangeReason)>[];
      await _scene(
        tester,
        GlazeRadioGroup<String>(
          items: const [
            GlazeRadio(value: 'a', label: 'Alpha'),
            GlazeRadio(value: 'b', label: 'Beta'),
          ],
          value: computed(() => source.value),
          onValueChange: (String? next, d) => asked.add((next!, d.reason)),
        ),
      );
      CheckedState of(int i) => tester.getSemantics(find.byType(GlazePressable).at(i)).flagsCollection.isChecked;
      await _tap(tester, find.text('Beta').last);
      expect(asked, [('b', RadioChangeReason.itemPress)]);
      expect((source.value, of(0), of(1)), ('a', CheckedState.isTrue, CheckedState.isFalse));
      source.value = 'b';
      await _settle(tester);
      expect((of(0), of(1)), (CheckedState.isFalse, CheckedState.isTrue));
    });

    semanticsTest('GlazeSwitch', (tester) async {
      final source = signal(false);
      final asked = <bool>[];
      await _scene(
        tester,
        GlazeSwitch(
          label: 'Wi-Fi',
          checked: computed(() => source.value),
          onCheckedChange: (next, d) => asked.add(next),
        ),
      );
      Tristate toggled() => tester.getSemantics(find.byType(GlazePressable)).flagsCollection.isToggled;
      await _tap(tester, find.text('Wi-Fi'));
      expect(asked, [true]);
      expect((source.value, toggled()), (false, Tristate.isFalse));
      source.value = true;
      await _settle(tester);
      expect(toggled(), Tristate.isTrue);
    });

    semanticsTest('GlazeSegmentedControl', (tester) async {
      final source = signal<String?>('list');
      final asked = <String?>[];
      await _scene(
        tester,
        GlazeSegmentedControl<String>(
          segments: const [
            GlazeSegment(value: 'wall', label: 'Wall'),
            GlazeSegment(value: 'list', label: 'List'),
          ],
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
        ),
      );
      CheckedState of(String label) => tester.getSemantics(find.bySemanticsLabel(label)).flagsCollection.isChecked;
      await _tap(tester, find.text('Wall').last);
      expect(asked, ['wall']);
      expect((source.value, of('List'), of('Wall')), ('list', CheckedState.isTrue, CheckedState.isFalse));
      source.value = 'wall';
      await _settle(tester);
      expect((of('List'), of('Wall')), (CheckedState.isFalse, CheckedState.isTrue));
    });

    semanticsTest('GlazeTabs', (tester) async {
      final source = signal<String?>('a');
      final asked = <String?>[];
      await _scene(
        tester,
        GlazeTabs<String>(
          items: const [
            GlazeTab(value: 'a', label: 'Alpha'),
            GlazeTab(value: 'b', label: 'Beta'),
          ],
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
          panel: (context, v) => Text('panel $v'),
        ),
      );
      Tristate selected(String l) => tester.getSemantics(find.bySemanticsLabel(l)).flagsCollection.isSelected;
      await _tap(tester, find.text('Beta').last);
      expect(asked, ['b']);
      expect((source.value, selected('Alpha'), selected('Beta')), ('a', Tristate.isTrue, Tristate.isFalse));
      expect(find.text('panel a'), findsOneWidget);
      source.value = 'b';
      await _settle(tester);
      expect((selected('Alpha'), selected('Beta')), (Tristate.isFalse, Tristate.isTrue));
      expect(find.text('panel b'), findsOneWidget);
    });

    semanticsTest('GlazeNavMenu', (tester) async {
      final source = signal<String?>('nodes');
      final asked = <String?>[];
      await _scene(
        tester,
        GlazeNavMenu<String>(
          items: const [
            GlazeNavItem(value: 'nodes', label: 'Nodes'),
            GlazeNavItem(value: 'rules', label: 'Rules'),
          ],
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
        ),
      );
      Tristate selected(String l) => tester.getSemantics(find.bySemanticsLabel(l)).flagsCollection.isSelected;
      await _tap(tester, find.text('Rules').last);
      expect(asked, ['rules']);
      expect((source.value, selected('Nodes'), selected('Rules')), ('nodes', Tristate.isTrue, Tristate.isFalse));
      source.value = 'rules';
      await _settle(tester);
      expect((selected('Nodes'), selected('Rules')), (Tristate.isFalse, Tristate.isTrue));
    });

    testWidgets('GlazeSelect', (tester) async {
      final source = signal<String?>('debug');
      final asked = <String?>[];
      await _scene(
        tester,
        GlazeSelect<String>(
          items: const [
            GlazeSelectItem(value: 'debug', label: 'Debug'),
            GlazeSelectItem(value: 'info', label: 'Info'),
          ],
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
          placeholder: 'Level',
        ),
      );
      await _tap(tester, find.text('Debug'));
      await _tap(tester, find.text('Info'));
      expect(asked, ['info']);
      expect(source.value, 'debug');
      expect(find.text('Debug'), findsOneWidget, reason: 'the trigger still shows the app\'s value');
      expect(find.text('Info'), findsNothing, reason: 'the list closed after the choice');
      source.value = 'info';
      await _settle(tester);
      expect(find.text('Info'), findsOneWidget);
      expect(find.text('Debug'), findsNothing);
    });

    testWidgets('GlazeSelect open is controlled the same way', (tester) async {
      final source = signal(false);
      final asked = <bool>[];
      await _scene(
        tester,
        GlazeSelect<String>(
          items: const [
            GlazeSelectItem(value: 'debug', label: 'Debug'),
            GlazeSelectItem(value: 'info', label: 'Info'),
          ],
          open: computed(() => source.value),
          onOpenChange: (next, d) => asked.add(next),
          placeholder: 'Level',
        ),
      );
      await _tap(tester, find.text('Level'));
      expect(asked, [true]);
      expect(find.text('Debug'), findsNothing, reason: 'not opened until the app says so');
      source.value = true;
      await _settle(tester);
      expect(find.text('Debug'), findsOneWidget);
    });

    semanticsTest('GlazeListbox', (tester) async {
      final source = signal<String?>('a');
      final asked = <String?>[];
      await _scene(
        tester,
        GlazeListbox<String>(
          items: const [
            GlazeListboxItem(value: 'a', label: 'Apple'),
            GlazeListboxItem(value: 'b', label: 'Banana'),
          ],
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
        ),
      );
      Tristate selected(String l) => tester.getSemantics(find.text(l)).flagsCollection.isSelected;
      await _tap(tester, find.text('Banana').last);
      expect(asked, ['b']);
      expect((source.value, selected('Apple'), selected('Banana')), ('a', Tristate.isTrue, Tristate.isFalse));
      source.value = 'b';
      await _settle(tester);
      expect((selected('Apple'), selected('Banana')), (Tristate.isFalse, Tristate.isTrue));
    });

    semanticsTest('GlazeMultiListbox', (tester) async {
      final source = signal<Set<String>>({'a'});
      final asked = <Set<String>>[];
      await _scene(
        tester,
        GlazeMultiListbox<String>(
          items: const [
            GlazeListboxItem(value: 'a', label: 'Apple'),
            GlazeListboxItem(value: 'b', label: 'Banana'),
          ],
          values: computed(() => source.value),
          onValuesChange: (next, d) => asked.add(next),
        ),
      );
      Tristate selected(String l) => tester.getSemantics(find.text(l)).flagsCollection.isSelected;
      await _tap(tester, find.text('Banana').last);
      expect(asked.length, 1);
      expect(asked.single, {'a', 'b'});
      expect((selected('Apple'), selected('Banana')), (Tristate.isTrue, Tristate.isFalse));
      source.value = {'a', 'b'};
      await _settle(tester);
      expect((selected('Apple'), selected('Banana')), (Tristate.isTrue, Tristate.isTrue));
    });
  });

  group('layers, tables, trees and files', () {
    testWidgets('GlazePopover open', (tester) async {
      final source = signal(false);
      final shownOpen = computed(() => source.value);
      final asked = <(bool, PopoverOpenReason)>[];
      await _scene(
        tester,
        Overlay(
          initialEntries: [
            OverlayEntry(
              builder: (context) => Align(
                alignment: Alignment.topLeft,
                child: GlazePopover(
                  open: shownOpen,
                  onOpenChange: (next, d) => asked.add((next, d.reason)),
                  trigger: (context, t) => GlazeButton(label: 'Details', focusNode: t.focusNode, onPressed: t.toggle),
                  content: (context) => const Text('Host mac'),
                ),
              ),
            ),
          ],
        ),
      );
      await _tap(tester, find.text('Details'));
      expect(asked.map((a) => a.$1), [true]);
      expect(find.text('Host mac'), findsNothing);
      source.value = true;
      await _settle(tester);
      expect(find.text('Host mac'), findsOneWidget);
      await _tap(tester, find.text('Details'));
      expect(asked.map((a) => a.$1), [true, false]);
      expect(find.text('Host mac'), findsOneWidget, reason: 'still open until the app closes it');
      source.value = false;
      await _settle(tester);
      expect(find.text('Host mac'), findsNothing);
    });

    testWidgets('GlazeMenu open', (tester) async {
      final source = signal(false);
      final shownOpen = computed(() => source.value);
      final asked = <bool>[];
      await _scene(
        tester,
        Overlay(
          initialEntries: [
            OverlayEntry(
              builder: (context) => Align(
                alignment: Alignment.topLeft,
                child: GlazeMenu(
                  open: shownOpen,
                  onOpenChange: (next, d) => asked.add(next),
                  items: [GlazeMenuItem(label: 'Rename', onSelect: () {})],
                  trigger: (context, t) => GlazeButton(label: 'Actions', focusNode: t.focusNode, onPressed: t.toggle),
                ),
              ),
            ),
          ],
        ),
      );
      await _tap(tester, find.text('Actions'));
      expect(asked, [true]);
      expect(find.text('Rename'), findsNothing);
      source.value = true;
      await _settle(tester);
      expect(find.text('Rename'), findsOneWidget);
    });

    testWidgets('GlazeAlertDialog open', (tester) async {
      final source = signal(false);
      final shownOpen = computed(() => source.value);
      final asked = <bool>[];
      await _scene(
        tester,
        Overlay(
          initialEntries: [
            OverlayEntry(
              builder: (context) => Align(
                alignment: Alignment.topLeft,
                child: GlazeAlertDialog(
                  open: shownOpen,
                  onOpenChange: (next, d) => asked.add(next),
                  title: 'Revert?',
                  confirmLabel: 'Revert',
                  trigger: (context, t) => GlazeButton(label: 'Open it', focusNode: t.focusNode, onPressed: t.toggle),
                ),
              ),
            ),
          ],
        ),
      );
      await _tap(tester, find.text('Open it'));
      expect(asked, [true]);
      expect(find.text('Revert?'), findsNothing);
      source.value = true;
      await _settle(tester);
      expect(find.text('Revert?'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await _settle(tester);
      expect(asked, [true, false]);
      expect(find.text('Revert?'), findsOneWidget, reason: 'Escape asks; the app decides');
    });

    testWidgets('GlazeDrawer open and snapPoint', (tester) async {
      final open = signal(false);
      final shownOpen = computed(() => open.value);
      final shownSnap = computed(() => const SnapPoint.fraction(0.5));
      final asked = <bool>[];
      await _scene(
        tester,
        Overlay(
          initialEntries: [
            OverlayEntry(
              builder: (context) => Align(
                alignment: Alignment.topLeft,
                child: GlazeDrawer(
                  open: shownOpen,
                  snapPoint: shownSnap,
                  onOpenChange: (next, d) => asked.add(next),
                  title: 'Studio Display',
                  trigger: (context, t) => GlazeButton(label: 'Details', focusNode: t.focusNode, onPressed: t.toggle),
                  content: (context) => const Text('Serial C02'),
                ),
              ),
            ),
          ],
        ),
      );
      await _tap(tester, find.text('Details'));
      expect(asked, [true]);
      expect(find.text('Serial C02'), findsNothing);
      open.value = true;
      await _settle(tester);
      expect(find.text('Serial C02'), findsOneWidget);
    });

    testWidgets('GlazeAgentDisclosure open', (tester) async {
      final source = signal(false);
      final asked = <bool>[];
      await _scene(
        tester,
        GlazeAgentDisclosure(
          title: 'Read file',
          open: computed(() => source.value),
          onOpenChange: (next, d) => asked.add(next),
          content: (context) => const Text('result body'),
        ),
      );
      await _tap(tester, find.text('Read file'));
      double panel() => tester.getSize(find.byType(GlazeAgentDisclosurePanel)).height;
      expect(asked, [true]);
      expect(panel(), 0);
      source.value = true;
      await _settle(tester);
      expect(panel(), greaterThan(0));
    });

    testWidgets('GlazeThinkingSteps open', (tester) async {
      final source = signal(false);
      final asked = <bool>[];
      await _scene(
        tester,
        GlazeThinkingSteps(
          steps: Readable.constant([
            GlazeThinkingStep(
              id: 'one',
              label: 'Plan the change',
              status: Readable.constant(GlazeThinkingStatus.complete),
            ),
          ]),
          open: computed(() => source.value),
          onOpenChange: (next, d) => asked.add(next),
        ),
      );
      expect(find.text('Plan the change'), findsNothing);
      await _tap(tester, find.text('Thinking').last);
      expect(asked, [true]);
      expect(find.text('Plan the change'), findsNothing);
      source.value = true;
      await _settle(tester);
      expect(find.text('Plan the change'), findsOneWidget);
    });

    testWidgets('GlazeTable selection and sort', (tester) async {
      final selection = signal<Set<String>>({});
      final sort = signal<GlazeTableSort?>(null);
      final selections = <Set<String>>[];
      final sorts = <GlazeTableSort?>[];
      final rows = [('a', 'Zed'), ('b', 'Amy')];
      await _scene(
        tester,
        GlazeTable<(String, String), String>(
          columns: [
            GlazeTableColumn(id: 'name', label: 'Name', sortBy: (r) => r.$2, cell: (context, r, _) => Text(r.$2)),
          ],
          rows: Readable.constant(rows),
          rowKey: (r) => r.$1,
          selectionMode: TableSelectionMode.multiple,
          selection: computed(() => selection.value),
          onSelectionChange: (next, d) => selections.add(next),
          sort: computed(() => sort.value),
          onSortChange: (next, d) => sorts.add(next),
        ),
        size: const Size(320, 200),
      );
      List<String> order() => [
        for (final t in tester.widgetList<Text>(
          find.descendant(of: find.byType(GlazeTable<(String, String), String>), matching: find.byType(Text)),
        ))
          if (t.data == 'Zed' || t.data == 'Amy') t.data!,
      ];
      expect(order(), ['Zed', 'Amy']);
      await _tap(tester, find.text('Amy').last);
      expect(selections, [
        {'b'},
      ]);
      expect(selection.value, isEmpty);
      selection.value = {'b'};
      await _settle(tester);
      await _tap(tester, find.text('Name'));
      expect(sorts.length, 1);
      expect(order(), ['Zed', 'Amy'], reason: 'the sort is the app\'s until it writes it');
      sort.value = const GlazeTableSort('name');
      await _settle(tester);
      expect(order(), ['Amy', 'Zed']);
    });

    testWidgets('GlazeWaterfall value and expanded', (tester) async {
      final value = signal<String?>(null);
      final expanded = signal<Set<String>>({});
      final values = <String?>[];
      final expandeds = <Set<String>>[];
      await _scene(
        tester,
        GlazeWaterfall(
          items: const [
            GlazeWaterfallSpan(
              value: 'root',
              label: 'root',
              start: 0,
              duration: 100,
              children: [GlazeWaterfallSpan(value: 'kid', label: 'kid', start: 10, duration: 20)],
            ),
          ],
          value: computed(() => value.value),
          onValueChange: (next, d) => values.add(next),
          expanded: computed(() => expanded.value),
          onExpandedChange: (next, d) => expandeds.add(next),
          nameWidth: 120,
        ),
        size: const Size(480, 160),
      );
      await _tap(tester, find.byType(GlazeIcon).first);
      expect(expandeds, [
        {'root'},
      ]);
      expect(find.text('kid'), findsNothing);
      expanded.value = {'root'};
      await _settle(tester);
      expect(find.text('kid'), findsOneWidget);
      await _tap(tester, find.text('kid'));
      expect(values, ['kid']);
      expect(value.value, isNull);
      value.value = 'kid';
      await _settle(tester);
      expect(find.text('kid'), findsOneWidget);
    });

    testWidgets('GlazeFileInput files', (tester) async {
      final source = signal(const <GlazeFile>[]);
      final asked = <List<GlazeFile>>[];
      await _scene(
        tester,
        GlazeFileInput(
          value: computed(() => source.value),
          onPick: () async => const [GlazeFile(name: 'a.txt', size: 1)],
          onValueChange: (next, d) => asked.add(next),
        ),
      );
      await _tap(tester, find.text('Browse files'));
      await tester.pump();
      expect(asked.length, 1);
      expect(asked.single.single.name, 'a.txt');
      expect(find.text('a.txt'), findsNothing);
      source.value = const [GlazeFile(name: 'a.txt', size: 1)];
      await _settle(tester);
      expect(find.text('a.txt'), findsOneWidget);
    });
  });

  group('text fields', () {
    String shown(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText)).controller.text;

    testWidgets('GlazeInput text: an edit is asked, reverted, and followed once the app writes it', (tester) async {
      final source = signal('');
      final asked = <(String, InputChangeReason)>[];
      await _scene(
        tester,
        GlazeInput(value: computed(() => source.value), onValueChange: (next, d) => asked.add((next, d.reason))),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      tester.testTextInput.enterText('abc');
      await tester.pump();
      expect(asked, [('abc', InputChangeReason.inputChange)]);
      expect(source.value, '');
      expect(shown(tester), '', reason: 'a controlled field shows the app\'s text');
      source.value = 'abc';
      await tester.pump();
      expect(shown(tester), 'abc');
      source.value = 'xyz';
      await tester.pump();
      expect(shown(tester), 'xyz');
    });

    testWidgets('GlazeInput text: the app follows in the callback', (tester) async {
      final source = signal('');
      await _scene(
        tester,
        GlazeInput(value: computed(() => source.value), onValueChange: (next, d) => source.value = next),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      tester.testTextInput.enterText('abc');
      await tester.pump();
      expect((source.value, shown(tester)), ('abc', 'abc'));
    });

    testWidgets('GlazeTextarea text', (tester) async {
      final source = signal('');
      final asked = <String>[];
      await _scene(
        tester,
        GlazeTextarea(value: computed(() => source.value), onValueChange: (next, d) => asked.add(next)),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      tester.testTextInput.enterText('hello');
      await tester.pump();
      expect(asked, ['hello']);
      expect(shown(tester), '');
      source.value = 'hello';
      await tester.pump();
      expect(shown(tester), 'hello');
    });

    testWidgets('GlazeOtpInput value', (tester) async {
      final source = signal('');
      final asked = <String>[];
      final commits = <String>[];
      await _scene(
        tester,
        GlazeOtpInput(
          length: 4,
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
          onValueCommit: (code, d) => commits.add(code),
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      tester.testTextInput.enterText('1234');
      await tester.pump();
      expect(asked, ['1234']);
      expect(shown(tester), '', reason: 'the field shows the app\'s code');
      expect(commits, isEmpty, reason: 'the commit reports a code that was written, and nothing was');
      source.value = '1234';
      await tester.pump();
      expect(shown(tester), '1234');
    });

    testWidgets('GlazeTokenInput tokens', (tester) async {
      final source = signal(const <String>[]);
      final asked = <List<String>>[];
      await _scene(
        tester,
        GlazeTokenInput<String>(
          value: computed(() => source.value),
          onValueChange: (next, d) => asked.add(next),
          placeholder: 'Add a tag',
        ),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      tester.testTextInput.enterText('design');
      await tester.pump();
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(asked.length, 1);
      expect(asked.single, ['design']);
      expect(find.text('design'), findsNothing);
      source.value = const ['design'];
      await _settle(tester);
      expect(find.text('design'), findsOneWidget);
    });

    testWidgets('GlazeInputMessage text and queue', (tester) async {
      final text = signal('');
      final status = signal(InputMessageStatus.streaming);
      final queue = signal(const <QueuedMessage>[]);
      final asked = <String>[];
      final queued = <List<QueuedMessage>>[];
      await _scene(
        tester,
        GlazeInputMessage(
          text: computed(() => text.value),
          onTextChange: (next, d) => asked.add(next),
          status: computed(() => status.value),
          queue: computed(() => queue.value),
          onQueueChange: (next, d) => queued.add(next),
          onStop: (_) {},
        ),
        size: const Size(420, 300),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      await tester.enterText(find.byType(EditableText), 'follow up');
      await tester.pump();
      expect(asked.last, 'follow up');
      expect(shown(tester), '', reason: 'the draft is the app\'s text');
      text.value = 'follow up';
      await tester.pump();
      expect(shown(tester), 'follow up');
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(queued.length, 1);
      expect(queued.single.single.text, 'follow up');
      expect(queue.value, isEmpty);
      queue.value = queued.single;
      await _settle(tester);
      expect(find.text('follow up'), findsWidgets);
    });

    testWidgets('GlazeInputMessage value and files', (tester) async {
      final handle = tester.ensureSemantics();
      final value = signal(TokenValue.empty);
      final files = signal(const <GlazeFile>[]);
      final asked = <TokenValue>[];
      final attached = <List<GlazeFile>>[];
      await _scene(
        tester,
        GlazeInputMessage(
          value: computed(() => value.value),
          onValueChange: (next, d) => asked.add(next),
          files: computed(() => files.value),
          onFilesChange: (next, d) => attached.add(next),
          readClipboardFiles: () async => const [GlazeFile(name: 'shot.png', size: 10, mimeType: 'image/png')],
        ),
        size: const Size(420, 300),
      );
      await tester.tap(find.byType(EditableText));
      await tester.pump();
      await tester.enterText(find.byType(EditableText), 'hi');
      await tester.pump();
      expect(asked.last.offsetText, 'hi');
      expect(shown(tester), '');
      value.value = TokenValue.text('hi');
      await tester.pump();
      expect(shown(tester), 'hi');
      await tester.sendKeyDownEvent(LogicalKeyboardKey.control);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyV);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.control);
      await tester.pump();
      await tester.pump();
      expect(attached.length, 1);
      expect(files.value, isEmpty);
      expect(find.bySemanticsLabel(RegExp('shot.png')), findsNothing);
      files.value = attached.single;
      await _settle(tester);
      expect(find.bySemanticsLabel(RegExp('shot.png')), findsWidgets);
      handle.dispose();
    });
  });

  group('a Readable swapped on rebuild is followed', () {
    testWidgets('GlazeRadioGroup, GlazeSwitch and GlazeTabs show the new readable', (tester) async {
      final handle = tester.ensureSemantics();
      final a = signal<String?>('a');
      final b = signal<String?>('b');
      final onA = signal(false);
      final onB = signal(true);
      late StateSetter set;
      var useB = false;
      await _scene(
        tester,
        StatefulBuilder(
          builder: (context, setState) {
            set = setState;
            return Column(
              children: [
                GlazeRadioGroup<String>(
                  items: const [
                    GlazeRadio(value: 'a', label: 'Alpha'),
                    GlazeRadio(value: 'b', label: 'Beta'),
                  ],
                  value: useB ? b : a,
                ),
                GlazeSwitch(label: 'Wi-Fi', checked: useB ? onB : onA),
                GlazeTabs<String>(
                  items: const [
                    GlazeTab(value: 'a', label: 'One'),
                    GlazeTab(value: 'b', label: 'Two'),
                  ],
                  value: useB ? b : a,
                  panel: (context, v) => Text('panel $v'),
                ),
              ],
            );
          },
        ),
        size: const Size(320, 400),
      );
      CheckedState radio(int i) => tester.getSemantics(find.byType(GlazePressable).at(i)).flagsCollection.isChecked;
      Tristate tab(String l) => tester.getSemantics(find.bySemanticsLabel(l)).flagsCollection.isSelected;
      expect((radio(0), tab('One')), (CheckedState.isTrue, Tristate.isTrue));
      set(() => useB = true);
      await _settle(tester);
      expect((radio(0), radio(1)), (CheckedState.isFalse, CheckedState.isTrue));
      expect((tab('One'), tab('Two')), (Tristate.isFalse, Tristate.isTrue));
      expect(tester.getSemantics(find.byType(GlazePressable).at(2)).flagsCollection.isToggled, Tristate.isTrue);
      handle.dispose();
    });
  });
}
