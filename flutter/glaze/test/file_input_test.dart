import 'dart:async';
import 'dart:ui' show SemanticsAction, SemanticsRole, SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';
// ignore: implementation_imports
import 'package:rill/rill.dart';

import 'golden.dart';

const _size = Size(360, 260);

GlazeFile _f(String name, [int size = 1200, String? mime]) => GlazeFile(name: name, size: size, mimeType: mime);

final _two = [_f('wall-config.yaml', 2400, 'application/yaml'), _f('subscription.txt', 880000, 'text/plain')];

Widget _input({
  Signal<List<GlazeFile>>? files,
  Future<List<GlazeFile>?> Function()? onPick,
  Readable<bool>? dragging,
  Readable<bool>? disabled,
  Readable<bool>? invalid,
  bool multiple = true,
  List<String>? accept,
  int? maxSize,
  int? maxFiles,
  ValueChanged<List<GlazeFileRejection>>? onRejected,
  ValueChanged<List<GlazeFile>>? onChange,
  String? description,
}) => SizedBox(
  width: 320,
  child: GlazeFileInput(
    value: files,
    onPick: onPick,
    dragging: dragging,
    disabled: disabled,
    invalid: invalid,
    multiple: multiple,
    accept: accept,
    maxSize: maxSize,
    maxFiles: maxFiles,
    onRejected: onRejected,
    onValueChange: (next, _) {
      files?.value = next;
      onChange?.call(next);
    },
    description: description,
  ),
);

Future<void> _key(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pump();
}

Future<void> _tab(WidgetTester tester) async {
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  await tester.pump();
}

void main() {
  for (final mode in modes) {
    Future<void> shot(WidgetTester tester, String name, Widget child) async {
      await pumpGlaze(tester, child, mode: mode, size: _size);
      await expectGolden(tester, 'file_input/$name-${mode.name}');
    }

    testWidgets('golden empty (${mode.name})', (tester) async {
      await shot(tester, 'empty', _input(description: '.yaml, .json or .txt, up to 5 MB'));
    });
    testWidgets('golden drag-over (${mode.name})', (tester) async {
      await shot(tester, 'drag', _input(dragging: Readable.constant(true), description: '.yaml, .json or .txt'));
    });
    testWidgets('golden with files (${mode.name})', (tester) async {
      await shot(tester, 'files', _input(files: signal(_two)));
    });
    testWidgets('golden invalid (${mode.name})', (tester) async {
      await shot(tester, 'error', _input(invalid: Readable.constant(true), description: 'Only .yaml and .json'));
    });
    testWidgets('golden disabled (${mode.name})', (tester) async {
      await shot(tester, 'disabled', _input(disabled: Readable.constant(true), files: signal([_two.first])));
    });
  }

  group('rules', () {
    test('accept matches extensions and mime patterns', () {
      const r = GlazeFileRules(accept: ['.JSON', 'image/*', 'application/pdf'], multiple: true);
      final out = r.apply(const [], [
        _f('a.json'),
        _f('b.png', 1, 'image/png'),
        _f('c.pdf', 1, 'application/pdf; charset=x'),
        _f('d.txt', 1, 'text/plain'),
        _f('e', 1),
      ]);
      expect(out.accepted.map((f) => f.name), ['a.json', 'b.png', 'c.pdf']);
      expect(out.rejected.map((r) => r.file.name), ['d.txt', 'e']);
      expect(out.rejected.first.reasons, [GlazeFileRejectReason.fileType]);
    });

    test('size and count limits, with every reason', () {
      const r = GlazeFileRules(multiple: true, maxSize: 100, minSize: 10, maxFiles: 2);
      final out = r.apply([_f('x', 50)], [_f('big', 500), _f('tiny', 1), _f('ok', 50), _f('late', 50)]);
      expect(out.files.map((f) => f.name), ['x', 'ok']);
      expect(out.rejected[0].reasons, [GlazeFileRejectReason.fileTooLarge]);
      expect(out.rejected[1].reasons, [GlazeFileRejectReason.fileTooSmall]);
      expect(out.rejected[2].reasons, [GlazeFileRejectReason.tooManyFiles]);
    });

    test('single mode replaces; a rejection leaves the current file', () {
      const r = GlazeFileRules(accept: ['.yaml']);
      final a = r.apply([_f('old.yaml')], [_f('new.yaml'), _f('extra.yaml')]);
      expect(a.files.map((f) => f.name), ['new.yaml']);
      expect(a.rejected.single.reasons, [GlazeFileRejectReason.tooManyFiles]);
      final cur = [_f('old.yaml')];
      final b = r.apply(cur, [_f('bad.txt')]);
      expect(identical(b.files, cur), isTrue);
    });

    test('file sizes read like UI SDK', () {
      expect(formatGlazeFileSize(0), '0 bytes');
      expect(formatGlazeFileSize(1), '1 byte');
      expect(formatGlazeFileSize(999), '999 bytes');
      expect(formatGlazeFileSize(1200), '1.2 kB');
      expect(formatGlazeFileSize(12000), '12 kB');
      expect(formatGlazeFileSize(2000), '2 kB');
      expect(formatGlazeFileSize(3400000), '3.4 MB');
    });
  });

  group('picking', () {
    testWidgets('a press, Enter and Space call onPick and the files join', (tester) async {
      var calls = 0;
      final files = signal(<GlazeFile>[]);
      await pumpGlaze(
        tester,
        _input(
          files: files,
          onPick: () async {
            calls++;
            return [_f('f$calls.yaml')];
          },
        ),
        size: const Size(360, 480),
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(calls, 1);
      expect(files.peek().map((f) => f.name), ['f1.yaml']);
      await tester.tap(find.text('Drag and drop files here'));
      await tester.pump();
      expect(calls, 2, reason: 'the zone is clickable');
      expect(find.text('f1.yaml'), findsOneWidget);
      // The click left focus on the Browse button: Enter and Space pick too.
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(calls, 3);
      await _key(tester, LogicalKeyboardKey.enter);
      expect(calls, 4);
      await _key(tester, LogicalKeyboardKey.space);
      expect(calls, 5);
      expect(files.peek().length, 5);
    });

    testWidgets('one click is one pick even though the button is inside the zone', (tester) async {
      var calls = 0;
      final c = Completer<List<GlazeFile>?>();
      await pumpGlaze(
        tester,
        _input(
          onPick: () {
            calls++;
            return c.future;
          },
        ),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(calls, 1, reason: 'a pending pick ignores presses');
      c.complete(null);
      await tester.pump();
      await tester.tap(find.text('Browse files'));
      expect(calls, 2);
    });

    testWidgets('a cancelled pick changes nothing', (tester) async {
      final files = signal([_f('keep.yaml')]);
      var changed = 0;
      await pumpGlaze(
        tester,
        _input(files: files, onPick: () async => null, onChange: (_) => changed++),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(files.peek().single.name, 'keep.yaml');
      expect(changed, 0);
    });

    testWidgets('rules reject with reasons and add nothing', (tester) async {
      final files = signal(<GlazeFile>[]);
      List<GlazeFileRejection>? rejected;
      await pumpGlaze(
        tester,
        _input(
          files: files,
          accept: ['.yaml'],
          maxSize: 1000,
          onRejected: (r) => rejected = r,
          onPick: () async => [_f('a.txt', 10), _f('b.yaml', 5000)],
        ),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(files.peek(), isEmpty);
      expect(rejected!.map((r) => r.reasons), [
        [GlazeFileRejectReason.fileType],
        [GlazeFileRejectReason.fileTooLarge],
      ]);
    });

    testWidgets('maxFiles keeps the first and rejects the rest', (tester) async {
      final files = signal(<GlazeFile>[]);
      List<GlazeFileRejection>? rejected;
      await pumpGlaze(
        tester,
        _input(
          files: files,
          maxFiles: 2,
          onRejected: (r) => rejected = r,
          onPick: () async => [_f('a'), _f('b'), _f('c')],
        ),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(files.peek().map((f) => f.name), ['a', 'b']);
      expect(rejected!.single.reasons, [GlazeFileRejectReason.tooManyFiles]);
    });

    testWidgets('single mode replaces', (tester) async {
      final files = signal([_f('old.yaml')]);
      await pumpGlaze(
        tester,
        _input(files: files, multiple: false, onPick: () async => [_f('new.yaml')]),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      expect(files.peek().map((f) => f.name), ['new.yaml']);
      expect(find.text('old.yaml'), findsNothing);
    });

    testWidgets('disabled ignores presses', (tester) async {
      var calls = 0;
      await pumpGlaze(
        tester,
        _input(
          disabled: Readable.constant(true),
          onPick: () async {
            calls++;
            return null;
          },
        ),
        size: _size,
      );
      await tester.tap(find.text('Browse files'), warnIfMissed: false);
      await tester.tap(find.text('Drag and drop files here'), warnIfMissed: false);
      await tester.pump();
      expect(calls, 0);
    });

    testWidgets('a widget disposed while a pick is pending does not throw', (tester) async {
      final c = Completer<List<GlazeFile>?>();
      final files = signal(<GlazeFile>[]);
      await pumpGlaze(
        tester,
        _input(files: files, onPick: () => c.future),
        size: _size,
      );
      await tester.tap(find.text('Browse files'));
      await tester.pump();
      await tester.pumpWidget(const SizedBox());
      c.complete([_f('late.yaml')]);
      await tester.pump();
      expect(tester.takeException(), isNull);
      expect(files.peek(), isEmpty);
    });
  });

  group('external add', () {
    testWidgets('the helper applies the same rules and the list shows the files', (tester) async {
      final files = signal(<GlazeFile>[]);
      List<GlazeFileRejection>? rejected;
      const rules = GlazeFileRules(accept: ['.yaml'], multiple: true);
      await pumpGlaze(
        tester,
        _input(files: files, accept: ['.yaml']),
        size: _size,
      );
      final out = GlazeFileInput.add(
        files,
        [_f('ok.yaml'), _f('no.png', 1, 'image/png')],
        rules: rules,
        onRejected: (r) => rejected = r,
        onValueChange: (v, _) => files.value = v,
      );
      await tester.pump();
      expect(out.accepted.single.name, 'ok.yaml');
      expect(rejected!.single.file.name, 'no.png');
      expect(find.text('ok.yaml'), findsOneWidget);
      expect(find.text('no.png'), findsNothing);
    });

    testWidgets('an outside write to the app source is followed, never reported', (tester) async {
      final files = signal(<GlazeFile>[]);
      final changes = <List<GlazeFile>>[];
      await pumpGlaze(
        tester,
        _input(files: files, onChange: changes.add),
        size: _size,
      );
      files.value = [_f('set-outside.yaml')];
      await tester.pump();
      expect(find.text('set-outside.yaml'), findsOneWidget);
      expect(changes, isEmpty, reason: 'onChange is for the user');
      await tester.tap(find.bySemanticsLabel('Remove set-outside.yaml'), warnIfMissed: false);
    });
  });

  group('rows', () {
    testWidgets('remove removes, and focus goes to a neighbor, then the button', (tester) async {
      final files = signal([_f('a.yaml'), _f('b.yaml'), _f('c.yaml')]);
      await pumpGlaze(tester, _input(files: files), size: _size);
      // Tab: the Browse button, then the list's single stop (row a).
      await _tab(tester);
      await _tab(tester);
      await _key(tester, LogicalKeyboardKey.arrowDown);
      await _key(tester, LogicalKeyboardKey.delete);
      expect(files.peek().map((f) => f.name), ['a.yaml', 'c.yaml']);
      expect(_focusedRowText(tester), 'c.yaml');
      await _key(tester, LogicalKeyboardKey.backspace);
      expect(files.peek().map((f) => f.name), ['a.yaml']);
      expect(_focusedRowText(tester), 'a.yaml');
      await _key(tester, LogicalKeyboardKey.delete);
      expect(files.peek(), isEmpty);
      expect(FocusManager.instance.primaryFocus?.debugLabel, 'GlazeFileInput');
    });

    testWidgets('the list is one Tab stop and the remove button is outside it', (tester) async {
      await pumpGlaze(tester, _input(files: signal([_f('a.yaml'), _f('b.yaml')])), size: _size);
      await _tab(tester); // Browse
      await _tab(tester); // row a
      expect(_focusedRowText(tester), 'a.yaml');
      await _tab(tester); // leaves the list
      expect(FocusManager.instance.primaryFocus?.debugLabel, isNot(startsWith('GlazeFileInput.row')));
    });

    testWidgets('the remove button removes the row', (tester) async {
      final files = signal([_f('a.yaml'), _f('b.yaml')]);
      final changes = <List<GlazeFile>>[];
      await pumpGlaze(
        tester,
        _input(files: files, onChange: changes.add),
        size: _size,
      );
      final x = find.byType(GlazeButton).at(1); // the first row's remove
      await tester.tap(x);
      await tester.pump();
      expect(files.peek().map((f) => f.name), ['b.yaml']);
      expect(changes.single.single.name, 'b.yaml');
    });
  });

  group('drag-over', () {
    testWidgets('the dragging readable drives the look', (tester) async {
      final drag = signal(false);
      await pumpGlaze(tester, _input(dragging: drag), size: _size);
      Future<Color> glyph() async {
        final icon = tester.widget<GlazeIcon>(find.byType(GlazeIcon).first);
        return icon.color ?? const Color(0x00000000);
      }

      // The glyph's color moves from muted to the ink while the drag is over.
      final rest = await glyph();
      drag.value = true;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));
      final over = await glyph();
      expect(over, isNot(rest));
      drag.value = false;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));
      expect(await glyph(), rest);
    });
  });

  group('field', () {
    testWidgets('a field label press focuses the button; invalid and hint flow in', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        SizedBox(
          width: 320,
          child: GlazeField(
            label: 'Config file',
            description: 'YAML or JSON.',
            error: Readable.constant('Pick a YAML file.'),
            control: (context, c) => GlazeFileInput(
              invalid: c.invalid,
              disabled: c.disabled,
              focusNode: c.focusNode,
              semanticLabel: c.semanticLabel,
              semanticHint: c.semanticHint,
              isRequired: c.isRequired,
            ),
          ),
        ),
        size: const Size(360, 340),
      );
      await tester.tap(find.text('Config file'));
      await tester.pump();
      expect(FocusManager.instance.primaryFocus?.debugLabel, isNotNull);
      final button = tester.getSemantics(find.bySemanticsLabel('Config file'));
      expect(button.getSemanticsData().flagsCollection.isButton, isTrue);
      handle.dispose();
    });
  });

  group('semantics', () {
    testWidgets('a labelled button, a list of named items, labelled remove buttons', (tester) async {
      final handle = tester.ensureSemantics();
      await pumpGlaze(
        tester,
        _input(files: signal(_two), invalid: Readable.constant(true)),
        size: _size,
      );
      final browse = tester.getSemantics(find.bySemanticsLabel('Browse files')).getSemanticsData();
      expect(browse.flagsCollection.isButton, isTrue);
      expect(browse.hasAction(SemanticsAction.tap), isTrue);

      final list = tester.getSemantics(find.bySemanticsLabel('Files')).getSemanticsData();
      expect(list.role, SemanticsRole.list);
      final item = tester.getSemantics(find.bySemanticsLabel('wall-config.yaml, 2.4 kB')).getSemanticsData();
      expect(item.role, SemanticsRole.listItem);
      expect(find.bySemanticsLabel('subscription.txt, 880 kB'), findsOneWidget);
      for (final name in ['wall-config.yaml', 'subscription.txt']) {
        final remove = tester.getSemantics(find.bySemanticsLabel('Remove $name')).getSemanticsData();
        expect(remove.flagsCollection.isButton, isTrue);
        expect(remove.hasAction(SemanticsAction.tap), isTrue);
      }
      final root = tester.getSemantics(find.bySemanticsLabel('Files')).parent!.getSemanticsData();
      expect(root.validationResult, SemanticsValidationResult.invalid);
      handle.dispose();
    });
  });
}

String? _focusedRowText(WidgetTester tester) {
  final ctx = FocusManager.instance.primaryFocus?.context;
  if (ctx == null) return null;
  String? found;
  void visit(Element e) {
    if (found != null) return;
    final w = e.widget;
    if (w is Text && w.data != null && w.data!.contains('.')) {
      found = w.data;
      return;
    }
    e.visitChildren(visit);
  }

  (ctx as Element).visitChildren(visit);
  return found;
}
