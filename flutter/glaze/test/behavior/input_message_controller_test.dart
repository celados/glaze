import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

typedef _Rig = ({
  InputMessageController c,
  Signal<InputMessageInputs> inputs,
  Signal<String> text,
  Signal<InputMessageStatus> status,
  Signal<List<QueuedMessage>> queue,
  Signal<List<GlazeFile>> files,
  List<(InputMessageSend, InputMessageSendReason)> sent,
  List<InputMessageQueueReason> queueReasons,
  List<InputMessageStopReason> stops,
});

_Rig _rig({
  bool queue = true,
  bool stop = true,
  bool cancelSend = false,
  List<String> history = const [],
  List<String> suggestions = const [],
  String? ghost,
}) {
  final text = signal('');
  final status = signal(InputMessageStatus.idle);
  final q = signal(const <QueuedMessage>[]);
  final files = signal(const <GlazeFile>[]);
  final sent = <(InputMessageSend, InputMessageSendReason)>[];
  final queueReasons = <InputMessageQueueReason>[];
  final stops = <InputMessageStopReason>[];
  final inputs = signal(
    InputMessageInputs(
      text: text,
      onTextChange: (next, _) => text.value = next,
      files: files,
      onFilesChange: (next, _) => files.value = next,
      attachments: true,
      status: status,
      queue: queue ? q : null,
      queueEnabled: queue,
      onQueueChange: (next, d) {
        queueReasons.add(d.reason);
        q.value = next;
      },
      onSend: (m, d) {
        sent.add((m, d.reason));
        if (cancelSend) d.cancel();
      },
      onStop: stop ? (d) => stops.add(d.reason) : null,
      history: Readable.constant(history),
      suggestions: Readable.constant(suggestions),
      placeholderSuggestion: Readable.constant(ghost),
    ),
  );
  return (
    c: InputMessageController(inputs: inputs),
    inputs: inputs,
    text: text,
    status: status,
    queue: q,
    files: files,
    sent: sent,
    queueReasons: queueReasons,
    stops: stops,
  );
}

void main() {
  group('send and stop', () {
    test('mode: send idle, stop streaming with an empty draft, queue with a draft', () {
      final r = _rig();
      expect(r.c.mode.peek(), InputMessageMode.send);
      expect(r.c.buttonEnabled.peek(), isFalse);
      r.status.value = InputMessageStatus.streaming;
      expect(r.c.mode.peek(), InputMessageMode.stop);
      expect(r.c.buttonEnabled.peek(), isTrue);
      r.text.value = 'more';
      expect(r.c.mode.peek(), InputMessageMode.queue);
    });

    test('without onStop, streaming with an empty draft is a disabled send', () {
      final r = _rig(stop: false);
      r.status.value = InputMessageStatus.streaming;
      expect(r.c.mode.peek(), InputMessageMode.send);
      expect(r.c.buttonEnabled.peek(), isFalse);
    });

    test('without the queue wired, streaming with a draft is stop', () {
      final r = _rig(queue: false);
      r.status.value = InputMessageStatus.streaming;
      r.text.value = 'x';
      expect(r.c.mode.peek(), InputMessageMode.stop);
    });

    test('submit sends the trimmed text, then the composer clears', () {
      final r = _rig();
      r.text.value = '  hello  ';
      expect(r.c.submit(), ChangeOutcome.committed);
      expect(r.sent.single.$1.text, 'hello');
      expect(r.sent.single.$2, InputMessageSendReason.submitKey);
      expect(r.text.peek(), '');
    });

    test('a canceled send keeps the draft', () {
      final r = _rig(cancelSend: true);
      r.text.value = 'keep';
      expect(r.c.submit(), ChangeOutcome.canceled);
      expect(r.text.peek(), 'keep');
    });

    test('nothing to send: no callback', () {
      final r = _rig();
      r.text.value = '   ';
      expect(r.c.submit(), ChangeOutcome.canceled);
      expect(r.sent, isEmpty);
    });

    test('files alone can be sent, and clear with the text', () {
      final r = _rig();
      r.files.value = const [GlazeFile(name: 'a.png', size: 1, mimeType: 'image/png')];
      r.c.press();
      expect(r.sent.single.$1.files.single.name, 'a.png');
      expect(r.sent.single.$2, InputMessageSendReason.sendPress);
      expect(r.files.peek(), isEmpty);
    });

    test('press in stop mode stops', () {
      final r = _rig();
      r.status.value = InputMessageStatus.streaming;
      r.c.press();
      expect(r.stops, [InputMessageStopReason.stopPress]);
      expect(r.sent, isEmpty);
    });
  });

  group('queue', () {
    test('a submit while streaming enqueues and clears; the edge dispatches the head', () {
      final r = _rig();
      r.c.statusChanged(InputMessageStatus.idle);
      r.status.value = InputMessageStatus.streaming;
      r.c.statusChanged(InputMessageStatus.streaming);
      r.text.value = 'first';
      r.c.submit();
      r.text.value = 'second';
      r.c.submit();
      expect([for (final q in r.queue.peek()) q.text], ['first', 'second']);
      expect(r.text.peek(), '');
      expect(r.sent, isEmpty);
      r.status.value = InputMessageStatus.idle;
      r.c.statusChanged(InputMessageStatus.idle);
      expect(r.sent.single.$1.text, 'first');
      expect(r.sent.single.$1.queuedId, isNotNull);
      expect(r.sent.single.$2, InputMessageSendReason.queueDispatch);
      expect([for (final q in r.queue.peek()) q.text], ['second']);
      expect(r.c.announcement.peek(), 'Message sent. 1 still queued.');
      expect(r.queueReasons, [
        InputMessageQueueReason.enqueue,
        InputMessageQueueReason.enqueue,
        InputMessageQueueReason.dispatch,
      ]);
    });

    test('edit pulls a row into the composer; remove, move and reorder', () {
      final r = _rig();
      r.queue.value = const [
        QueuedMessage(id: 'a', text: 'A'),
        QueuedMessage(id: 'b', text: 'B'),
        QueuedMessage(id: 'c', text: 'C'),
      ];
      r.c.moveQueued('a', 1);
      expect([for (final q in r.queue.peek()) q.id], ['b', 'a', 'c']);
      expect(r.c.moveQueued('b', -1), ChangeOutcome.canceled);
      r.c.reorderQueued(['c', 'b', 'a']);
      expect([for (final q in r.queue.peek()) q.id], ['c', 'b', 'a']);
      r.c.removeQueued('b');
      expect([for (final q in r.queue.peek()) q.id], ['c', 'a']);
      r.c.editQueued('a');
      expect(r.text.peek(), 'A');
      expect([for (final q in r.queue.peek()) q.id], ['c']);
      expect(r.queueReasons, [
        InputMessageQueueReason.moveKey,
        InputMessageQueueReason.drag,
        InputMessageQueueReason.removePress,
        InputMessageQueueReason.edit,
      ]);
    });

    test('a canceled queue change writes nothing', () {
      final r = _rig();
      r.inputs.value = InputMessageInputs(
        text: r.text,
        onTextChange: (next, _) => r.text.value = next,
        status: r.status,
        queue: r.queue,
        queueEnabled: true,
        onQueueChange: (_, d) => d.cancel(),
      );
      r.status.value = InputMessageStatus.streaming;
      r.text.value = 'x';
      r.c.submit();
      expect(r.queue.peek(), isEmpty);
      expect(r.text.peek(), 'x');
    });
  });

  group('history', () {
    test('ArrowUp walks back, ArrowDown walks forward to the draft', () {
      final r = _rig(history: ['one', 'two']);
      r.text.value = 'draft';
      expect(r.c.historyKey(up: true, caret: 0, selectionEnd: 0), isTrue);
      expect(r.text.peek(), 'two');
      r.c.historyKey(up: true, caret: 0, selectionEnd: 0);
      expect(r.text.peek(), 'one');
      expect(r.c.historyKey(up: true, caret: 0, selectionEnd: 0), isTrue, reason: 'consumed at the oldest');
      expect(r.text.peek(), 'one');
      r.c.historyKey(up: false, caret: 3, selectionEnd: 3);
      expect(r.text.peek(), 'two');
      r.c.historyKey(up: false, caret: 3, selectionEnd: 3);
      expect(r.text.peek(), 'draft');
      expect(r.c.historyIndex.peek(), isNull);
    });

    test('a caret below the first line moves within the text', () {
      final r = _rig(history: ['one']);
      r.text.value = 'a\nb';
      expect(r.c.historyKey(up: true, caret: 3, selectionEnd: 3), isFalse);
      expect(r.c.historyKey(up: false, caret: 3, selectionEnd: 3), isFalse, reason: 'not browsing');
    });
  });

  group('suggestions', () {
    test('open while empty; arrows highlight, Enter fills without sending', () {
      final r = _rig(suggestions: ['Plan', 'Summarize']);
      expect(r.c.suggestionsOpen.peek(), isTrue);
      expect(r.c.suggestionKey('ArrowUp'), isFalse, reason: 'nothing lit: falls through to history');
      expect(r.c.suggestionKey('ArrowDown'), isTrue);
      expect(r.c.activeSuggestion.peek(), 0);
      r.c.suggestionKey('ArrowDown');
      r.c.suggestionKey('ArrowDown');
      expect(r.c.activeSuggestion.peek(), 1);
      r.c.suggestionKey('ArrowUp');
      expect(r.c.activeSuggestion.peek(), 0);
      expect(r.c.suggestionKey('Enter'), isTrue);
      expect(r.text.peek(), 'Plan');
      expect(r.sent, isEmpty);
      expect(r.c.suggestionsOpen.peek(), isFalse);
    });

    test('Escape drops the highlight; typing closes the list', () {
      final r = _rig(suggestions: ['Plan']);
      r.c.suggestionKey('ArrowDown');
      r.c.suggestionKey('Escape');
      expect(r.c.activeSuggestion.peek(), isNull);
      r.text.value = 'p';
      expect(r.c.suggestionsOpen.peek(), isFalse);
      expect(r.c.suggestionKey('ArrowDown'), isFalse);
    });

    test('the placeholder suggestion fills on Tab', () {
      final r = _rig(ghost: 'Draft a reply');
      expect(r.c.ghost.peek(), 'Draft a reply');
      expect(r.c.fillPlaceholderSuggestion(), isTrue);
      expect(r.text.peek(), 'Draft a reply');
      expect(r.c.ghost.peek(), isNull);
      expect(r.c.fillPlaceholderSuggestion(), isFalse);
    });
  });

  test('agent actions: send, stop, fillSuggestion', () {
    final r = _rig(suggestions: ['Plan']);
    final target = AgentTarget.of(r.c, kind: 'input-message', actions: InputMessageController.agentActions);
    expect(target.canCall('send'), isFalse);
    target.call('fillSuggestion', {'index': 0});
    expect(r.text.peek(), 'Plan');
    target.call('send');
    expect(r.sent.single.$2, InputMessageSendReason.imperative);
    r.status.value = InputMessageStatus.streaming;
    target.call('stop');
    expect(r.stops, [InputMessageStopReason.imperative]);
  });
}
