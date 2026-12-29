// RawListbox with a consumer that is not Glaze's: it supplies only data and
// a builder (falsifier 1), and the behavior (selection merging, disabled
// skipping, typeahead, the funnel, focus) comes from the controller.
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/raw.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';
import 'package:rill_test/rill_test.dart';

import '../support/writes.dart';

List<ListboxOption<String>> _fruits() => [
  const ListboxOption('a', 'Apple'),
  const ListboxOption('b', 'Banana'),
  ListboxOption('c', 'Cherry', disabled: Readable.constant(true)),
  const ListboxOption('d', 'Date'),
  const ListboxOption('e', 'Elder'),
];

// The whole consumer: a column of rows, each a text with markers.
Widget _layout(BuildContext context, RawListboxParts<String> parts) =>
    parts.list(Column(children: [for (final o in parts.options) parts.option(o.value)]));

Widget _row(BuildContext context, RawListboxOption<String> o) => Reactive(
  builder: (context) => SizedBox(
    height: 20,
    child: Text('${o.value}${o.state.selected.value ? '*' : ''}${o.state.highlighted.value ? '>' : ''}'),
  ),
);

Widget _host(Widget child) => Directionality(
  textDirection: TextDirection.ltr,
  child: FocusScope(
    autofocus: true,
    child: Align(alignment: Alignment.topLeft, child: child),
  ),
);

String? _focused() => FocusManager.instance.primaryFocus?.debugLabel?.replaceFirst('GlazeListbox row ', '');

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pump();
}

void main() {
  testWidgets('a custom list gets ranges, disabled skipping and typeahead from the controller', (tester) async {
    final values = signal<Set<String>>({});
    // Built from options alone: the layout reads the controller's options.
    await tester.pumpWidget(
      _host(
        RawListbox<String>.multiple(
          options: _fruits(),
          values: values,
          onValuesChange: writes(values),
          semanticLabel: 'Fruits',
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    await tester.tap(find.text('a'));
    await tester.pump();
    expect(values.value, {'a'});
    await _key(tester, LogicalKeyboardKey.arrowDown);
    await _key(tester, LogicalKeyboardKey.arrowDown);
    expect(_focused(), 'Date', reason: 'Cherry is disabled');
    await tester.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
    await _key(tester, LogicalKeyboardKey.arrowUp);
    await tester.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
    expect(values.value, {'a', 'b'}, reason: 'a range from the anchor, skipping nothing selectable');
    expect(find.text('b*>'), findsOneWidget);
    await _key(tester, LogicalKeyboardKey.keyE);
    expect(_focused(), 'Elder');
    await _key(tester, LogicalKeyboardKey.enter);
    expect(values.value, {'a', 'b', 'e'});
    await tester.pump(const Duration(seconds: 1));
  });

  testWidgets('mounted the way runApp does: the Tab stop takes focus after the first frame', (tester) async {
    final value = signal<String?>('d');
    await tester.mountApp(
      _host(
        RawListbox<String>(
          options: _fruits(),
          value: value,
          onValueChange: writes(value),
          focusTabStop: true,
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    await tester.pump();
    expect(_focused(), 'Date');
    await _key(tester, LogicalKeyboardKey.arrowDown);
    expect(value.value, 'e', reason: 'automatic: selection follows focus');
  });

  testWidgets('the funnel through the widget (uncontrolled): cancel and override', (tester) async {
    final asked = <String>[];
    await tester.pumpWidget(
      _host(
        RawListbox<String>(
          options: _fruits(),
          defaultValue: 'a',
          onValueChange: (next, d) {
            asked.add('$next ${d.reason.vocabulary} ${d.source.name}');
            if (next == 'b') d.cancel();
            if (next == 'e') d.override('d');
          },
          activation: ListboxActivation.manual,
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    expect(find.text('a*'), findsOneWidget, reason: 'defaultValue');
    await tester.tap(find.text('b'));
    await tester.pump();
    expect(find.text('a*'), findsOneWidget, reason: 'canceled');
    await tester.tap(find.text('e'));
    await tester.pump();
    expect(find.text('d*'), findsOneWidget, reason: 'overridden');
    expect(asked, ['b item-press touch', 'e item-press touch'], reason: 'the tester taps with a touch');
  });

  testWidgets('controlled: the app writes in the callback and its own writes are followed without it', (tester) async {
    final value = signal<String?>('a');
    final asked = <String>[];
    await tester.pumpWidget(
      _host(
        RawListbox<String>(
          options: _fruits(),
          value: value,
          onValueChange: writes(value, (next, d) {
            asked.add('$next');
            if (next == 'b') d.cancel();
          }),
          activation: ListboxActivation.manual,
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    await tester.tap(find.text('b'));
    await tester.pump();
    expect(value.value, 'a');
    await tester.tap(find.text('d'));
    await tester.pump();
    expect(value.value, 'd');
    value.value = 'b';
    await tester.pump();
    expect(find.text('b*'), findsOneWidget);
    expect(asked, ['b', 'd']);
  });

  testWidgets('controlled read-only: a choice is asked and the list stays put', (tester) async {
    final value = signal<String?>('a');
    final asked = <String?>[];
    await tester.pumpWidget(
      _host(
        RawListbox<String>(
          options: _fruits(),
          value: value,
          onValueChange: (next, _) => asked.add(next),
          activation: ListboxActivation.manual,
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    await tester.tap(find.text('d'));
    await tester.pump();
    expect(asked, ['d']);
    expect(value.value, 'a');
    expect(find.text('a*'), findsOneWidget);
  });

  testWidgets('one commit: no reader sees the new value with the old highlight', (tester) async {
    final value = signal<String?>('a');
    final controller = ListboxController<String>(
      inputs: Readable.constant(ListboxInputs(options: _fruits(), value: value, onValueChange: writes(value))),
      multiple: false,
    );
    final seen = <String>[];
    final stop = effect(() => '${value.value}/${controller.highlighted.value?.$1}', (v, _, _) {
      seen.add(v);
    });
    await tester.pumpWidget(
      _host(RawListbox<String>.controller(controller: controller, optionBuilder: _row, builder: _layout)),
    );
    await tester.tap(find.text('a*'));
    await tester.pump();
    await _key(tester, LogicalKeyboardKey.arrowDown);
    await _key(tester, LogicalKeyboardKey.end);
    await _key(tester, LogicalKeyboardKey.home);
    stop();
    expect(seen, ['a/null', 'a/a', 'b/b', 'e/e', 'a/a']);
  });

  testWidgets('new items: the focus order is current before the next key press', (tester) async {
    final items = signal(_fruits());
    await tester.pumpWidget(
      _host(
        Reactive(
          builder: (context) => RawListbox<String>(options: items.value, optionBuilder: _row, builder: _layout),
        ),
      ),
    );
    await tester.tap(find.text('b'));
    await tester.pump();
    expect(_focused(), 'Banana');
    // Banana leaves; Zed joins at the top.
    items.value = [
      const ListboxOption('z', 'Zed'),
      for (final o in _fruits())
        if (o.value != 'b') o,
    ];
    await tester.pump();
    expect(_focused(), 'Apple', reason: 'the option now at Banana\'s place');
    await _key(tester, LogicalKeyboardKey.arrowDown);
    expect(_focused(), 'Date', reason: 'Cherry is still disabled, in the new order');
    await _key(tester, LogicalKeyboardKey.home);
    expect(_focused(), 'Zed');
  });

  testWidgets('new configuration lands in the frame it changes in: Tab stop and disabled, one build', (tester) async {
    final items = signal(_fruits());
    ListboxController<String>? controller;
    var layouts = 0;
    final tabStops = <int>[];
    await tester.pumpWidget(
      _host(
        Reactive(
          builder: (context) => RawListbox<String>(
            options: items.value,
            optionBuilder: (context, o) => Reactive(
              builder: (context) => SizedBox(height: 20, child: Text('${o.value}${o.state.disabled.value ? '-' : ''}')),
            ),
            builder: (context, parts) {
              layouts++;
              controller = parts.controller;
              // What the controller derives, read while this frame builds.
              tabStops.add(parts.controller.tabStop.peek());
              return _layout(context, parts);
            },
          ),
        ),
      ),
    );
    expect((layouts, tabStops.last), (1, 0));
    // Apple becomes disabled: the Tab stop moves to Banana.
    items.value = [ListboxOption('a', 'Apple', disabled: Readable.constant(true)), ..._fruits().skip(1)];
    await tester.pump();
    expect(find.text('a-'), findsOneWidget, reason: 'the row is disabled in this frame');
    expect(controller!.tabStop.peek(), 1);
    expect((layouts, tabStops.last), (2, 1), reason: 'one build, already seeing the new Tab stop');
    await tester.pump();
    expect(layouts, 2, reason: 'no catch-up build in the next frame');
    // Equal configuration (fresh but equal options) changes nothing.
    items.value = [ListboxOption('a', 'Apple', disabled: items.peek().first.disabled), ..._fruits().skip(1)];
    await tester.pump();
    expect(controller!.tabStop.peek(), 1);
  });

  testWidgets('a replaced controller: the old one\'s pending first apply does not act on the new one', (tester) async {
    final a = ListboxController<String>(
      inputs: Readable.constant(ListboxInputs(options: _fruits(), value: signal<String?>('a'))),
      multiple: false,
    );
    final b = ListboxController<String>(
      inputs: Readable.constant(ListboxInputs(options: _fruits(), value: signal<String?>('d'))),
      multiple: false,
    );
    final which = signal(a);
    Widget app() => _host(
      Reactive(
        builder: (context) => RawListbox<String>.controller(
          controller: which.value,
          focusTabStop: true,
          optionBuilder: _row,
          builder: _layout,
        ),
      ),
    );
    // Build once outside a frame (as runApp does), swap before the frame's
    // post-frame callbacks run, then let them run.
    final owner = tester.binding.buildOwner!;
    tester.binding.attachRootWidget(tester.binding.wrapWithDefaultView(app()));
    owner.buildScope(tester.binding.rootElement!);
    which.value = b;
    owner.buildScope(tester.binding.rootElement!);
    await tester.pump();
    await tester.pump();
    expect(_focused(), 'Date', reason: 'b\'s Tab stop, not a\'s');
    // a's highlight no longer drives focus.
    a.highlight('b');
    await tester.pump();
    expect(_focused(), 'Date');
  });

  testWidgets('a move by keys scrolls the option into view', (tester) async {
    final many = [for (var i = 0; i < 20; i++) ListboxOption('$i', 'Row $i')];
    await tester.pumpWidget(
      _host(
        SizedBox(
          height: 60,
          width: 100,
          child: RawListbox<String>(
            options: many,
            optionBuilder: _row,
            builder: (context, parts) => SingleChildScrollView(child: _layout(context, parts)),
          ),
        ),
      ),
    );
    await tester.tap(find.text('0'));
    await tester.pump();
    for (var i = 0; i < 9; i++) {
      await _key(tester, LogicalKeyboardKey.arrowDown);
    }
    await tester.pumpAndSettle();
    expect(_focused(), 'Row 9');
    final row = tester.getRect(find.textContaining(RegExp(r'^9')));
    expect(row.top >= 0 && row.bottom <= 60, isTrue, reason: '$row');
  });
}
