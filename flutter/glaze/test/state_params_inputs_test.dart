// The state params of the data-entry components (input, textarea, token input,
// file input) and the table's sort and selection, in the three shapes UI SDK
// has for every state:
//   (a) controlled, the app writes its own source in the change callback;
//   (b) controlled read-only: the callback only listens, the component never
//       writes and keeps showing the app's value;
//   (c) uncontrolled `defaultX`: the component owns the state and writes it
//       itself, after the callback, unless it cancels or overrides.
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(460, 260);

Future<void> _scene(WidgetTester tester, Widget child) => pumpGlaze(
  tester,
  SizedBox(key: UniqueKey(), width: 420, height: 220, child: child),
  size: _size,
);

String _shown(WidgetTester tester) => tester.widget<EditableText>(find.byType(EditableText)).controller.text;

Future<void> _type(WidgetTester tester, String text) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
  tester.testTextInput.enterText(text);
  await tester.pump();
}

class _Node {
  const _Node(this.id, this.name, this.latency);
  final String id;
  final String name;
  final int latency;
}

const _nodes = [_Node('a', 'Tokyo', 42), _Node('b', 'Osaka', 18), _Node('c', 'Seoul', 90)];

final _columns = <GlazeTableColumn<_Node>>[
  GlazeTableColumn(id: 'name', label: 'Name', sortBy: (n) => n.name, cell: (context, n, _) => Text(n.name)),
  GlazeTableColumn(
    id: 'latency',
    label: 'Latency',
    sortBy: (n) => n.latency,
    cell: (context, n, _) => Text('${n.latency} ms'),
  ),
];

Widget _table({
  Readable<GlazeTableSort?>? sort,
  GlazeTableSort? defaultSort,
  GlazeChangeCallback<GlazeTableSort?, TableChangeReason>? onSortChange,
  Readable<Set<String>>? selection,
  Set<String> defaultSelection = const {},
  GlazeChangeCallback<Set<String>, TableChangeReason>? onSelectionChange,
}) => GlazeTable<_Node, String>(
  columns: _columns,
  rows: Readable.constant(_nodes),
  rowKey: (n) => n.id,
  sort: sort,
  defaultSort: defaultSort,
  onSortChange: onSortChange,
  selectionMode: TableSelectionMode.single,
  selection: selection,
  defaultSelection: defaultSelection,
  onSelectionChange: onSelectionChange,
  semanticLabel: 'Nodes',
);

List<String> _order(WidgetTester tester) {
  final found = [for (final n in _nodes) (n.name, tester.getTopLeft(find.text(n.name)).dy)];
  found.sort((a, b) => a.$2.compareTo(b.$2));
  return [for (final f in found) f.$1];
}

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  for (final textarea in [false, true]) {
    final name = textarea ? 'GlazeTextarea' : 'GlazeInput';
    Widget field({
      Readable<String>? value,
      String defaultValue = '',
      GlazeChangeCallback<String, InputChangeReason>? onValueChange,
    }) => textarea
        ? GlazeTextarea(value: value, defaultValue: defaultValue, onValueChange: onValueChange)
        : GlazeInput(value: value, defaultValue: defaultValue, onValueChange: onValueChange);

    group('$name value', () {
      testWidgets('(a) controlled, written in onValueChange', (tester) async {
        final source = signal('');
        await _scene(tester, field(value: source, onValueChange: (v, _) => source.value = v));
        await _type(tester, 'abc');
        expect((source.value, _shown(tester)), ('abc', 'abc'));
        source.value = 'xyz';
        await tester.pump();
        expect(_shown(tester), 'xyz');
      });

      testWidgets('(b) controlled read-only stays put', (tester) async {
        final source = signal('one');
        final asked = <String>[];
        await _scene(tester, field(value: source, onValueChange: (v, _) => asked.add(v)));
        await _type(tester, 'one!');
        expect(asked, ['one!']);
        expect(source.value, 'one');
        expect(_shown(tester), 'one');
      });

      testWidgets('(b) a computed is a valid controlled value', (tester) async {
        final source = signal('a');
        await _scene(tester, field(value: computed(() => source.value.toUpperCase())));
        expect(_shown(tester), 'A');
        source.value = 'b';
        await tester.pump();
        expect(_shown(tester), 'B');
      });

      testWidgets('(c) uncontrolled: defaultValue, callback, cancel and override', (tester) async {
        var mode = 'ok';
        final asked = <String>[];
        await _scene(
          tester,
          field(
            defaultValue: 'hi',
            onValueChange: (v, d) {
              asked.add(v);
              if (mode == 'cancel') d.cancel();
              if (mode == 'override') d.override('OVERRIDDEN');
            },
          ),
        );
        expect(_shown(tester), 'hi');
        await _type(tester, 'hello');
        expect(asked, ['hello']);
        expect(_shown(tester), 'hello');
        mode = 'cancel';
        await _type(tester, 'nope');
        expect(_shown(tester), 'hello');
        mode = 'override';
        await _type(tester, 'again');
        expect(_shown(tester), 'OVERRIDDEN');
      });
    });
  }

  group('GlazeTokenInput value', () {
    Widget tokens({
      Readable<List<String>>? value,
      List<String> defaultValue = const [],
      GlazeChangeCallback<List<String>, TokenInputChangeReason>? onValueChange,
    }) => GlazeTokenInput<String>(
      value: value,
      defaultValue: defaultValue,
      onValueChange: onValueChange,
      placeholder: 'Add a tag',
    );

    Future<void> add(WidgetTester tester, String text) async {
      await _type(tester, text);
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
    }

    testWidgets('(a) controlled, written in onValueChange', (tester) async {
      final source = signal(const <String>[]);
      await _scene(tester, tokens(value: source, onValueChange: (v, _) => source.value = v));
      await add(tester, 'design');
      expect(source.value, ['design']);
      expect(find.text('design'), findsOneWidget);
    });

    testWidgets('(b) controlled read-only stays put', (tester) async {
      final source = signal(const <String>['a']);
      final asked = <List<String>>[];
      await _scene(tester, tokens(value: source, onValueChange: (v, _) => asked.add(v)));
      await add(tester, 'b');
      expect(asked, [
        ['a', 'b'],
      ]);
      expect(source.value, ['a']);
      expect(find.text('b'), findsNothing, reason: 'no chip: the app has not followed');
      expect(_shown(tester), '', reason: 'asked and not canceled: the draft is handed over');
    });

    testWidgets('(c) uncontrolled: defaultValue, callback, cancel and override', (tester) async {
      var mode = 'ok';
      await _scene(
        tester,
        tokens(
          defaultValue: const ['a'],
          onValueChange: (v, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(['X']);
          },
        ),
      );
      expect(find.text('a'), findsOneWidget);
      await add(tester, 'b');
      expect(find.text('b'), findsOneWidget);
      expect(_shown(tester), '');
      mode = 'cancel';
      await add(tester, 'c');
      expect(_shown(tester), 'c', reason: 'canceled: the draft stays in the field');
      mode = 'override';
      await _type(tester, '');
      await add(tester, 'd');
      expect(find.text('X'), findsOneWidget);
    });

    testWidgets('the draft: inputValue controlled read-only', (tester) async {
      final draft = signal('q');
      final asked = <String>[];
      await _scene(tester, GlazeTokenInput<String>(inputValue: draft, onInputValueChange: (v, _) => asked.add(v)));
      expect(_shown(tester), 'q');
      await _type(tester, 'qq');
      expect(asked, ['qq']);
      expect((draft.value, _shown(tester)), ('q', 'q'));
      draft.value = 'z';
      await tester.pump();
      expect(_shown(tester), 'z');
    });

    testWidgets('the draft: defaultInputValue uncontrolled with cancel', (tester) async {
      var cancel = false;
      await _scene(
        tester,
        GlazeTokenInput<String>(
          defaultInputValue: 'seed',
          onInputValueChange: (v, d) {
            if (cancel) d.cancel();
          },
        ),
      );
      expect(_shown(tester), 'seed');
      await _type(tester, 'seed!');
      expect(_shown(tester), 'seed!');
      cancel = true;
      await _type(tester, 'nope');
      expect(_shown(tester), 'seed!');
    });

    testWidgets('the draft: written in onInputValueChange follows', (tester) async {
      final draft = signal('');
      await _scene(tester, GlazeTokenInput<String>(inputValue: draft, onInputValueChange: (v, _) => draft.value = v));
      await _type(tester, 'abc');
      expect((draft.value, _shown(tester)), ('abc', 'abc'));
    });
  });

  group('GlazeFileInput value', () {
    const a = GlazeFile(name: 'a.txt', size: 1);
    const b = GlazeFile(name: 'b.txt', size: 1);
    Widget input({
      Readable<List<GlazeFile>>? value,
      List<GlazeFile> defaultValue = const [],
      GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onValueChange,
    }) => GlazeFileInput(
      value: value,
      defaultValue: defaultValue,
      multiple: true,
      onPick: () async => const [b],
      onValueChange: onValueChange,
    );

    Future<void> pick(WidgetTester tester) async {
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      await tester.pump();
    }

    testWidgets('(a) controlled, written in onValueChange', (tester) async {
      final source = signal(const [a]);
      await _scene(tester, input(value: source, onValueChange: (v, _) => source.value = v));
      await pick(tester);
      expect(source.value.map((f) => f.name), ['a.txt', 'b.txt']);
      expect(find.text('b.txt'), findsOneWidget);
    });

    testWidgets('(b) controlled read-only stays put', (tester) async {
      final source = signal(const [a]);
      final asked = <List<GlazeFile>>[];
      await _scene(tester, input(value: source, onValueChange: (v, _) => asked.add(v)));
      await pick(tester);
      expect(asked.single.map((f) => f.name), ['a.txt', 'b.txt']);
      expect(source.value, [a]);
      expect(find.text('b.txt'), findsNothing);
    });

    testWidgets('(c) uncontrolled: defaultValue, callback, cancel and override', (tester) async {
      var mode = 'ok';
      await _scene(
        tester,
        input(
          defaultValue: const [a],
          onValueChange: (v, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(const [GlazeFile(name: 'z.txt', size: 1)]);
          },
        ),
      );
      expect(find.text('a.txt'), findsOneWidget);
      await pick(tester);
      expect(find.text('b.txt'), findsOneWidget);
      mode = 'cancel';
      await pick(tester);
      expect(find.text('b.txt'), findsOneWidget);
      mode = 'override';
      await pick(tester);
      expect(find.text('z.txt'), findsOneWidget);
      expect(find.text('a.txt'), findsNothing);
    });
  });

  group('GlazeTable sort and selection', () {
    testWidgets('(a) controlled sort written in onSortChange', (tester) async {
      final sort = signal<GlazeTableSort?>(null);
      await _scene(tester, _table(sort: sort, onSortChange: (v, _) => sort.value = v));
      await tester.tap(find.text('Latency'));
      await tester.pump();
      expect(sort.value, const GlazeTableSort('latency'));
      expect(_order(tester), ['Osaka', 'Tokyo', 'Seoul']);
    });

    testWidgets('(b) controlled read-only sort stays put', (tester) async {
      final sort = signal<GlazeTableSort?>(null);
      final asked = <GlazeTableSort?>[];
      await _scene(tester, _table(sort: sort, onSortChange: (v, _) => asked.add(v)));
      await tester.tap(find.text('Latency'));
      await tester.pump();
      expect(asked, [const GlazeTableSort('latency')]);
      expect(sort.value, isNull);
      expect(_order(tester), ['Tokyo', 'Osaka', 'Seoul']);
    });

    testWidgets('(c) uncontrolled sort: defaultSort, callback, cancel', (tester) async {
      var cancel = false;
      final asked = <GlazeTableSort?>[];
      await _scene(
        tester,
        _table(
          defaultSort: const GlazeTableSort('name'),
          onSortChange: (v, d) {
            asked.add(v);
            if (cancel) d.cancel();
          },
        ),
      );
      expect(_order(tester), ['Osaka', 'Seoul', 'Tokyo']);
      await tester.tap(find.text('Latency'));
      await tester.pump();
      expect(_order(tester), ['Osaka', 'Tokyo', 'Seoul']);
      cancel = true;
      await tester.tap(find.text('Name'));
      await tester.pump();
      expect(asked, hasLength(2));
      expect(_order(tester), ['Osaka', 'Tokyo', 'Seoul'], reason: 'canceled: the sort stayed');
    });

    testWidgets('(a) controlled selection written in onSelectionChange', (tester) async {
      final selection = signal(const <String>{});
      await _scene(tester, _table(selection: selection, onSelectionChange: (v, _) => selection.value = v));
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(selection.value, {'b'});
    });

    testWidgets('(b) controlled read-only selection stays put', (tester) async {
      final selection = signal(const <String>{'a'});
      final asked = <Set<String>>[];
      await _scene(tester, _table(selection: selection, onSelectionChange: (v, _) => asked.add(v)));
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(asked, [
        {'b'},
      ]);
      expect(selection.value, {'a'});
    });

    testWidgets('(c) uncontrolled selection: defaultSelection, callback, cancel and override', (tester) async {
      var mode = 'ok';
      final asked = <Set<String>>[];
      await _scene(
        tester,
        _table(
          defaultSelection: const {'a'},
          onSelectionChange: (v, d) {
            asked.add(v);
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override({'c'});
          },
        ),
      );
      await tester.tap(find.text('Tokyo'));
      await tester.pump();
      expect(asked, isEmpty, reason: 'already the default selection');
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(asked, [
        {'b'},
      ]);
      await tester.tap(find.text('Osaka'));
      await tester.pump();
      expect(asked, hasLength(1), reason: 'the write stood');
      mode = 'cancel';
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      expect(asked, hasLength(3), reason: 'canceled twice: asked twice');
      mode = 'override';
      await tester.tap(find.text('Tokyo'));
      await tester.pump();
      await tester.tap(find.text('Seoul'));
      await tester.pump();
      expect(asked, hasLength(4), reason: 'the override {c} stood, so Seoul is already selected');
    });
  });
}
