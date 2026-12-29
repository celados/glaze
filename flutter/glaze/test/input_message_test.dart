import 'dart:ui' show Tristate;

import 'package:flutter/foundation.dart' show TargetPlatform, debugDefaultTargetPlatformOverride;
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import 'golden.dart';
import 'support/writes.dart';

const _size = Size(420, 220);

Widget _composer({
  Signal<String>? text,
  Readable<InputMessageStatus>? status,
  Signal<List<QueuedMessage>>? queue,
  Signal<List<GlazeFile>>? files,
  List<String>? suggestions,
  String? ghost,
  List<String>? history,
  GlazeChangeCallback<InputMessageSend, InputMessageSendReason>? onSend,
  void Function(CommitDetails<InputMessageStopReason>)? onStop,
  Readable<bool>? disabled,
  String placeholder = 'Ask me anything…',
  bool slots = true,
  String stopLabel = 'Stop',
  bool steer = false,
  Future<List<GlazeFile>> Function()? readClipboardFiles,
  GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onFilesChange,
  GlazeChangeCallback<List<QueuedMessage>, InputMessageQueueReason>? onQueueChange,
  bool? attachments,
}) => SizedBox(
  width: 380,
  child: GlazeInputMessage(
    text: text,
    onTextChange: writeThrough<String, InputChangeReason>(text),
    status: status,
    queue: queue,
    files: files,
    onFilesChange: writeThrough(files, onFilesChange),
    onQueueChange: writeThrough(queue, onQueueChange),
    attachments: attachments,
    steer: steer,
    readClipboardFiles: readClipboardFiles,
    suggestions: suggestions == null ? null : Readable.constant(suggestions),
    placeholderSuggestion: ghost == null ? null : Readable.constant(ghost),
    history: history == null ? null : Readable.constant(history),
    onSend: onSend,
    onStop: onStop,
    disabled: disabled,
    placeholder: placeholder,
    stopLabel: stopLabel,
    leftSlot: slots
        ? (context, c) => GlazeButton.icon(icon: iconPaperclip, semanticLabel: 'Attach', onPressed: () {})
        : null,
  ),
);

Finder _send(String label) => find.bySemanticsLabel(label);

Future<void> _focus(WidgetTester tester) async {
  await tester.tap(find.byType(EditableText));
  await tester.pump();
}

// A 1x1 PNG, so a tile draws a real image.
final _png = Uint8List.fromList(const [
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, //
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
  0x89, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0xF8, 0x6F, 0x2E, 0xF8,
  0x0F, 0x00, 0x05, 0x83, 0x02, 0x7F, 0x1F, 0x5C, 0x40, 0x9E, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
  0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82,
]);

void main() {
  setUpAll(() => EditableText.debugDeterministicCursor = true);
  tearDownAll(() => EditableText.debugDeterministicCursor = false);

  group('send and stop', () {
    testWidgets('typing enables send; Enter sends the trimmed text and clears', (tester) async {
      final text = signal('');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      expect(tester.getSemantics(_send('Send')).flagsCollection.isEnabled, Tristate.isFalse);
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), '  Hi there ');
      await tester.pump();
      expect(tester.getSemantics(_send('Send')).flagsCollection.isEnabled, Tristate.isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(sent.single.text, 'Hi there');
      expect(text.peek(), '');
      handle.dispose();
    });

    testWidgets('Shift+Enter adds a line instead of sending', (tester) async {
      final text = signal('a');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, onSend: (m, _) => sent.add(m)),
        size: _size,
      );
      await _focus(tester);
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shift);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shift);
      await tester.pump();
      expect(sent, isEmpty);
    });

    testWidgets('while the agent runs the button is Stop; pressing it calls onStop', (tester) async {
      final status = signal(InputMessageStatus.idle);
      final stops = <InputMessageStopReason>[];
      await pumpGlaze(
        tester,
        _composer(status: status, onStop: (d) => stops.add(d.reason)),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      expect(_send('Send'), findsOneWidget);
      status.value = InputMessageStatus.streaming;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(_send('Stop'), findsOneWidget);
      expect(tester.getSemantics(_send('Stop')).flagsCollection.isEnabled, Tristate.isTrue);
      await tester.tap(_send('Stop'));
      await tester.pump();
      expect(stops, [InputMessageStopReason.stopPress]);
      status.value = InputMessageStatus.idle;
      await tester.pump(const Duration(milliseconds: 300));
      expect(_send('Send'), findsOneWidget);
      handle.dispose();
    });

    testWidgets('the stop button takes the app\'s name', (tester) async {
      final status = signal(InputMessageStatus.streaming);
      await pumpGlaze(
        tester,
        _composer(status: status, stopLabel: '停下', onStop: (_) {}),
        size: _size,
      );
      final handle = tester.ensureSemantics();
      await tester.pump(const Duration(milliseconds: 300));
      expect(_send('停下'), findsOneWidget);
      expect(_send('Stop'), findsNothing);
      handle.dispose();
    });

    testWidgets('the glyph swap waits for the leaving glyph', (tester) async {
      final status = signal(InputMessageStatus.idle);
      await pumpGlaze(
        tester,
        _composer(status: status, onStop: (_) {}),
        size: _size,
      );
      status.value = InputMessageStatus.streaming;
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      // Mid-exit: the arrow is still drawn, fading.
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconArrowUp), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.byWidgetPredicate((w) => w is GlazeIcon && w.icon == iconArrowUp), findsNothing);
    });
  });

  group('placeholder and suggestions', () {
    testWidgets('the placeholder shows while empty', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, placeholder: 'Message Acme'),
        size: _size,
      );
      expect(find.text('Message Acme'), findsOneWidget);
      text.value = 'x';
      await tester.pump();
      expect(find.text('Message Acme'), findsNothing);
    });

    testWidgets('ArrowDown highlights a suggestion, focus stays, Enter fills without sending', (tester) async {
      final text = signal('');
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, suggestions: ['Plan the week', 'Summarize this'], onSend: (m, _) => sent.add(m)),
        size: const Size(420, 300),
      );
      expect(find.text('Summarize this'), findsOneWidget);
      await _focus(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.pump();
      expect(tester.state<EditableTextState>(find.byType(EditableText)).widget.focusNode.hasFocus, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(text.peek(), 'Summarize this');
      expect(sent, isEmpty);
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Plan the week'), findsNothing, reason: 'a draft closes the list');
    });

    testWidgets('a click fills the suggestion', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, suggestions: ['Plan the week']),
        size: const Size(420, 300),
      );
      await tester.tap(find.text('Plan the week'));
      await tester.pump();
      expect(text.peek(), 'Plan the week');
    });

    testWidgets('Tab fills the placeholder suggestion', (tester) async {
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, ghost: 'Draft the changelog'),
        size: _size,
      );
      expect(find.text('Tab'), findsOneWidget);
      await _focus(tester);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      expect(text.peek(), 'Draft the changelog');
    });
  });

  testWidgets('history: ArrowUp recalls the last sent message, ArrowDown restores the draft', (tester) async {
    final text = signal('');
    await pumpGlaze(
      tester,
      _composer(text: text, history: ['earlier', 'latest']),
      size: _size,
    );
    await _focus(tester);
    await tester.enterText(find.byType(EditableText), 'draft');
    await tester.pump();
    tester
        .state<EditableTextState>(find.byType(EditableText))
        .userUpdateTextEditingValue(
          const TextEditingValue(text: 'draft', selection: TextSelection.collapsed(offset: 0)),
          SelectionChangedCause.keyboard,
        );
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
    await tester.pump();
    expect(text.peek(), 'latest');
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pump();
    expect(text.peek(), 'draft');
  });

  group('queue', () {
    testWidgets('a submit while streaming queues a row; the edge sends it', (tester) async {
      final text = signal('');
      final status = signal(InputMessageStatus.streaming);
      final queue = signal(const <QueuedMessage>[]);
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(text: text, status: status, queue: queue, onStop: (_) {}, onSend: (m, _) => sent.add(m)),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), 'follow up');
      await tester.pump();
      final handle = tester.ensureSemantics();
      expect(_send('Queue message'), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(queue.peek().single.text, 'follow up');
      expect(find.bySemanticsLabel(RegExp('Queued message 1 of 1: follow up')), findsOneWidget);
      status.value = InputMessageStatus.idle;
      await tester.pump();
      expect(sent.single.text, 'follow up');
      expect(sent.single.queuedId, isNotNull);
      expect(queue.peek(), isEmpty);
      await tester.pump(const Duration(milliseconds: 400));
      handle.dispose();
    });

    testWidgets('Alt+ArrowDown moves a row; Delete removes it; a drag reorders', (tester) async {
      final queue = signal(const [
        QueuedMessage(id: 'a', text: 'Alpha'),
        QueuedMessage(id: 'b', text: 'Bravo'),
        QueuedMessage(id: 'c', text: 'Charlie'),
      ]);
      await pumpGlaze(
        tester,
        _composer(status: Readable.constant(InputMessageStatus.streaming), queue: queue, onStop: (_) {}),
        size: const Size(420, 320),
      );
      await tester.tap(find.text('Alpha'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.sendKeyDownEvent(LogicalKeyboardKey.alt);
      await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.alt);
      await tester.pump();
      expect([for (final q in queue.peek()) q.id], ['b', 'a', 'c']);
      await tester.pump(const Duration(milliseconds: 300));
      // Drag Charlie to the top.
      final gesture = await tester.startGesture(tester.getCenter(find.text('Charlie')), kind: PointerDeviceKind.mouse);
      for (var i = 0; i < 10; i++) {
        await gesture.moveBy(const Offset(0, -16)); // the test surface draws at 2x
        await tester.pump();
      }
      await gesture.up();
      await tester.pump(const Duration(milliseconds: 300));
      expect([for (final q in queue.peek()) q.id], ['c', 'b', 'a']);
      await tester.tap(find.text('Bravo'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.sendKeyEvent(LogicalKeyboardKey.delete);
      await tester.pump();
      expect([for (final q in queue.peek()) q.id], ['c', 'a']);
      await tester.pump(const Duration(milliseconds: 300));
    });
  });

  group('steer', () {
    Future<void> chord(WidgetTester tester, LogicalKeyboardKey modifier) async {
      await tester.sendKeyDownEvent(modifier);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.sendKeyUpEvent(modifier);
      await tester.pump();
    }

    testWidgets('Ctrl+Enter while streaming sends the draft now (reason steer) and clears; Enter still queues', (
      tester,
    ) async {
      final text = signal('');
      final queue = signal(const <QueuedMessage>[]);
      final reasons = <InputMessageSendReason>[];
      final sent = <InputMessageSend>[];
      await pumpGlaze(
        tester,
        _composer(
          text: text,
          status: Readable.constant(InputMessageStatus.streaming),
          queue: queue,
          steer: true,
          onStop: (_) {},
          onSend: (m, d) {
            sent.add(m);
            reasons.add(d.reason);
          },
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await tester.enterText(find.byType(EditableText), 'actually, use the second one');
      await tester.pump();
      await chord(tester, LogicalKeyboardKey.control);
      expect(sent.single.text, 'actually, use the second one');
      expect(sent.single.queuedId, isNull);
      expect(reasons, [InputMessageSendReason.steer]);
      expect(text.peek(), '');
      expect(queue.peek(), isEmpty);
      await tester.enterText(find.byType(EditableText), 'and later');
      await tester.pump();
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(sent, hasLength(1), reason: 'plain Enter queues');
      expect(queue.peek().single.text, 'and later');
      await tester.pump(const Duration(milliseconds: 400));
    });

    testWidgets('Cmd+Enter steers on macOS', (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      final reasons = <InputMessageSendReason>[];
      await pumpGlaze(
        tester,
        _composer(
          text: signal('go left'),
          status: Readable.constant(InputMessageStatus.streaming),
          queue: signal(const <QueuedMessage>[]),
          steer: true,
          onStop: (_) {},
          onSend: (m, d) => reasons.add(d.reason),
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await chord(tester, LogicalKeyboardKey.meta);
      expect(reasons, [InputMessageSendReason.steer]);
    });

    testWidgets('a canceled steer keeps the draft', (tester) async {
      final text = signal('hold on');
      await pumpGlaze(
        tester,
        _composer(
          text: text,
          status: Readable.constant(InputMessageStatus.streaming),
          queue: signal(const <QueuedMessage>[]),
          steer: true,
          onStop: (_) {},
          onSend: (m, d) => d.cancel(),
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await chord(tester, LogicalKeyboardKey.control);
      expect(text.peek(), 'hold on');
    });

    testWidgets('without steer, or when idle, Ctrl+Enter is a plain send', (tester) async {
      final reasons = <InputMessageSendReason>[];
      await pumpGlaze(
        tester,
        _composer(
          text: signal('hi'),
          status: Readable.constant(InputMessageStatus.idle),
          steer: true,
          onSend: (m, d) => reasons.add(d.reason),
        ),
        size: _size,
      );
      await _focus(tester);
      await chord(tester, LogicalKeyboardKey.control);
      expect(reasons, [InputMessageSendReason.submitKey]);
    });

    testWidgets('Send now on a row sends it (steer, queuedId) and the row leaves', (tester) async {
      final queue = signal(const [QueuedMessage(id: 'a', text: 'Alpha'), QueuedMessage(id: 'b', text: 'Bravo')]);
      final sent = <(InputMessageSend, InputMessageSendReason)>[];
      final queueReasons = <InputMessageQueueReason>[];
      await pumpGlaze(
        tester,
        _composer(
          status: Readable.constant(InputMessageStatus.streaming),
          queue: queue,
          steer: true,
          onStop: (_) {},
          onSend: (m, d) => sent.add((m, d.reason)),
          onQueueChange: (q, d) => queueReasons.add(d.reason),
        ),
        size: const Size(420, 320),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.text('Alpha'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.tap(find.bySemanticsLabel('Send now: Alpha'));
      await tester.pump();
      expect(sent.single.$1.text, 'Alpha');
      expect(sent.single.$1.queuedId, 'a');
      expect(sent.single.$2, InputMessageSendReason.steer);
      expect([for (final q in queue.peek()) q.id], ['b']);
      expect(queueReasons, [InputMessageQueueReason.steer]);
      await tester.pump(const Duration(milliseconds: 400));
      handle.dispose();
    });

    testWidgets('a canceled Send now changes nothing', (tester) async {
      final queue = signal(const [QueuedMessage(id: 'a', text: 'Alpha')]);
      await pumpGlaze(
        tester,
        _composer(
          status: Readable.constant(InputMessageStatus.streaming),
          queue: queue,
          steer: true,
          onStop: (_) {},
          onSend: (m, d) => d.cancel(),
        ),
        size: const Size(420, 320),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.text('Alpha'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.tap(find.bySemanticsLabel('Send now: Alpha'));
      await tester.pump();
      expect([for (final q in queue.peek()) q.id], ['a']);
      handle.dispose();
    });

    testWidgets('no Send now without steer', (tester) async {
      await pumpGlaze(
        tester,
        _composer(
          status: Readable.constant(InputMessageStatus.streaming),
          queue: signal(const [QueuedMessage(id: 'a', text: 'Alpha')]),
          onStop: (_) {},
        ),
        size: const Size(420, 320),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.text('Alpha'));
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.bySemanticsLabel('Send now: Alpha'), findsNothing);
      handle.dispose();
    });

    testWidgets('the label is the app\'s and the controller steers by id (agent action too)', (tester) async {
      final queue = signal(const [QueuedMessage(id: 'a', text: 'Alpha')]);
      final sent = <InputMessageSend>[];
      InputMessageController? c;
      await pumpGlaze(
        tester,
        SizedBox(
          width: 380,
          child: GlazeInputMessage(
            status: Readable.constant(InputMessageStatus.streaming),
            queue: queue,
            onQueueChange: (next, _) => queue.value = next,
            steer: true,
            steerLabel: '马上发送',
            onSend: (m, _) => sent.add(m),
            leftSlot: (context, controller) {
              c = controller;
              return const SizedBox.shrink();
            },
          ),
        ),
        size: const Size(420, 320),
      );
      final handle = tester.ensureSemantics();
      await tester.tap(find.text('Alpha'));
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.bySemanticsLabel('马上发送: Alpha'), findsOneWidget);
      final steer = InputMessageController.agentActions.firstWhere((a) => a.id == 'steer');
      expect(steer.enabled!(c!), isTrue);
      steer.invoke(c!, const AgentCall({'id': 'a'}));
      await tester.pump();
      expect(sent.single.queuedId, 'a');
      expect(queue.peek(), isEmpty);
      await tester.pump(const Duration(milliseconds: 400));
      handle.dispose();
    });
  });

  group('paste files', () {
    Future<void> paste(WidgetTester tester) async {
      await tester.sendKeyDownEvent(LogicalKeyboardKey.control);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyV);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.control);
      await tester.pump();
      await tester.pump();
    }

    void clipboardText(WidgetTester tester, String text) {
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'Clipboard.getData') return <String, Object?>{'text': text};
        return null;
      });
      addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
    }

    testWidgets('pasted files attach with the paste reason, through the rules', (tester) async {
      final files = signal(const <GlazeFile>[]);
      final reasons = <FileInputChangeReason>[];
      var reads = 0;
      await pumpGlaze(
        tester,
        _composer(
          files: files,
          onFilesChange: (f, d) => reasons.add(d.reason),
          readClipboardFiles: () async {
            reads++;
            return const [
              GlazeFile(name: 'shot.png', size: 10, mimeType: 'image/png'),
              GlazeFile(name: 'notes.txt', size: 10, mimeType: 'text/plain'),
            ];
          },
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await paste(tester);
      expect(reads, 1);
      expect([for (final f in files.peek()) f.name], ['shot.png'], reason: 'the accept filter drops notes.txt');
      expect(reasons, [FileInputChangeReason.paste]);
      await tester.pump(const Duration(milliseconds: 400));
    });

    testWidgets('an empty result falls back to the text paste', (tester) async {
      clipboardText(tester, 'from the clipboard');
      final text = signal('');
      await pumpGlaze(
        tester,
        _composer(text: text, files: signal(const <GlazeFile>[]), readClipboardFiles: () async => const []),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await paste(tester);
      expect(text.peek(), 'from the clipboard');
    });

    testWidgets('without attachments the hook is not called and the text pastes', (tester) async {
      clipboardText(tester, 'plain');
      final text = signal('');
      var reads = 0;
      await pumpGlaze(
        tester,
        _composer(
          text: text,
          readClipboardFiles: () async {
            reads++;
            return const [GlazeFile(name: 'a.png', size: 1, mimeType: 'image/png')];
          },
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await paste(tester);
      expect(reads, 0);
      expect(text.peek(), 'plain');
    });

    testWidgets('a canceled attachments callback keeps the list', (tester) async {
      final files = signal(const <GlazeFile>[]);
      await pumpGlaze(
        tester,
        _composer(
          files: files,
          onFilesChange: (f, d) => d.cancel(),
          readClipboardFiles: () async => const [GlazeFile(name: 'a.png', size: 1, mimeType: 'image/png')],
        ),
        size: const Size(420, 300),
      );
      await _focus(tester);
      await paste(tester);
      expect(files.peek(), isEmpty);
    });
  });

  testWidgets('files: a tile removes; sending clears them', (tester) async {
    final files = signal(<GlazeFile>[
      GlazeFile(name: 'shot.png', size: _png.length, mimeType: 'image/png', bytes: _png),
      const GlazeFile(name: 'spec.pdf', size: 2048, mimeType: 'application/pdf'),
    ]);
    final sent = <InputMessageSend>[];
    await pumpGlaze(
      tester,
      _composer(files: files, onSend: (m, _) => sent.add(m)),
      size: const Size(420, 300),
    );
    final handle = tester.ensureSemantics();
    await tester.tap(find.bySemanticsLabel('Remove spec.pdf'));
    await tester.pump();
    expect([for (final f in files.peek()) f.name], ['shot.png']);
    await tester.tap(_send('Send'));
    await tester.pump();
    expect(sent.single.files.single.name, 'shot.png');
    expect(files.peek(), isEmpty);
    await tester.pump(const Duration(milliseconds: 400));
    handle.dispose();
  });

  testWidgets('disabled: Enter and the button send nothing', (tester) async {
    final sent = <InputMessageSend>[];
    await pumpGlaze(
      tester,
      _composer(text: signal('hello'), disabled: Readable.constant(true), onSend: (m, _) => sent.add(m)),
      size: _size,
    );
    await tester.tap(find.byType(GlazeInputMessage), warnIfMissed: false);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(sent, isEmpty);
  });

  for (final mode in modes) {
    group('goldens (${mode.name})', () {
      testWidgets('rest', (tester) async {
        await pumpGlaze(
          tester,
          _composer(placeholder: 'Message Acme'),
          mode: mode,
          size: const Size(420, 120),
        );
        await expectGolden(tester, 'input_message/rest-${mode.name}');
      });

      testWidgets('focused with a draft', (tester) async {
        await pumpGlaze(
          tester,
          _composer(text: signal('Why does the tunnel drop every few minutes?')),
          mode: mode,
          size: const Size(420, 120),
        );
        await _focus(tester);
        await tester.pump(const Duration(milliseconds: 200));
        await expectGolden(tester, 'input_message/draft-${mode.name}');
      });

      testWidgets('on a muted region a level up', (tester) async {
        // A muted area declared as level 2: the composer is surface 3, so it
        // holds in dark mode where surface 2 equals muted.
        await pumpGlaze(
          tester,
          Builder(
            builder: (context) => ColoredBox(
              color: GlazeTheme.of(context).colors.muted,
              child: Center(
                child: GlazeElevation(level: 2, child: _composer(placeholder: 'Message Acme')),
              ),
            ),
          ),
          mode: mode,
          size: const Size(420, 140),
        );
        await expectGolden(tester, 'input_message/on-muted-${mode.name}');
      });

      testWidgets('streaming: Stop', (tester) async {
        await pumpGlaze(
          tester,
          _composer(status: Readable.constant(InputMessageStatus.streaming), onStop: (_) {}),
          mode: mode,
          size: const Size(420, 120),
        );
        await expectGolden(tester, 'input_message/stop-${mode.name}');
      });

      testWidgets('suggestions', (tester) async {
        await pumpGlaze(
          tester,
          _composer(suggestions: ['Plan my week', 'Summarize the last meeting', 'Why is the tunnel slow?']),
          mode: mode,
          size: const Size(420, 260),
        );
        await _focus(tester);
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        await expectGolden(tester, 'input_message/suggestions-${mode.name}');
      });

      testWidgets('placeholder suggestion', (tester) async {
        await pumpGlaze(
          tester,
          _composer(ghost: 'Draft the release notes for 0.7'),
          mode: mode,
          size: const Size(420, 120),
        );
        await expectGolden(tester, 'input_message/ghost-${mode.name}');
      });

      testWidgets('files and queue', (tester) async {
        await pumpGlaze(
          tester,
          _composer(
            text: signal('One more thing'),
            status: Readable.constant(InputMessageStatus.streaming),
            onStop: (_) {},
            files: signal(<GlazeFile>[
              const GlazeFile(name: 'shot.png', size: 4096, mimeType: 'image/png'),
              const GlazeFile(name: 'spec.pdf', size: 2048, mimeType: 'application/pdf'),
            ]),
            queue: signal(const [
              QueuedMessage(id: 'a', text: 'Then check the DNS settings'),
              QueuedMessage(
                id: 'b',
                text: '',
                files: [GlazeFile(name: 'log.txt', size: 1)],
              ),
            ]),
          ),
          mode: mode,
          size: const Size(420, 300),
        );
        await expectGolden(tester, 'input_message/files-queue-${mode.name}');
      });
    });
  }
}
