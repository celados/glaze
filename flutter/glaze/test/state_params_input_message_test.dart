// The composer's state params in UI SDK's controlled / uncontrolled shape,
// per state: the draft (`value` as a TokenValue, or `text` as a string), the
// queue and the files. (a) controlled with a signal the app writes in the
// callback follows; (b) controlled read-only is asked and stays put; (c)
// uncontrolled `default*` starts it, writes it, and the callback can cancel or
// override.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

InputMessageController _c(InputMessageInputs inputs) => InputMessageController(inputs: signal(inputs));

const _a = QueuedMessage(id: 'a', text: 'A');
const _b = QueuedMessage(id: 'b', text: 'B');
const _f1 = GlazeFile(name: 'one.png', size: 1, mimeType: 'image/png');

void main() {
  group('draft as a TokenValue (value / defaultValue / onValueChange)', () {
    test('(a) controlled with a signal written in onValueChange', () {
      final value = signal(TokenValue.text('hi'));
      final c = _c(InputMessageInputs(value: value, onValueChange: (next, _) => value.value = next));
      expect(c.draft.peek().offsetText, 'hi');
      expect(c.requestValue(TokenValue.text('hello')), ChangeOutcome.committed);
      expect(value.peek().offsetText, 'hello');
      expect(c.draft.peek().offsetText, 'hello');
      // The app writes its own source: the component follows, no callback.
      value.value = TokenValue.text('app');
      expect(c.draft.peek().offsetText, 'app');
    });

    test('(b) controlled read-only is asked and stays put', () {
      final source = signal(TokenValue.text('hi'));
      final asked = <String>[];
      final c = _c(
        InputMessageInputs(value: computed(() => source.value), onValueChange: (n, _) => asked.add(n.offsetText)),
      );
      c.requestValue(TokenValue.text('hello'));
      expect(asked, ['hello']);
      expect(c.draft.peek().offsetText, 'hi');
      expect(source.peek().offsetText, 'hi');
    });

    test('(c) uncontrolled: defaultValue starts it; the callback can cancel or override', () {
      final asked = <String>[];
      var mode = 'pass';
      final c = _c(
        InputMessageInputs(
          defaultValue: TokenValue.text('start'),
          onValueChange: (next, d) {
            asked.add(next.offsetText);
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(TokenValue.text('clamped'));
          },
        ),
      );
      expect(c.draft.peek().offsetText, 'start');
      expect(c.requestValue(TokenValue.text('one')), ChangeOutcome.committed);
      expect(c.draft.peek().offsetText, 'one');
      mode = 'cancel';
      expect(c.requestValue(TokenValue.text('two')), ChangeOutcome.canceled);
      expect(c.draft.peek().offsetText, 'one');
      mode = 'override';
      expect(c.requestValue(TokenValue.text('three')), ChangeOutcome.overridden);
      expect(c.draft.peek().offsetText, 'clamped');
      expect(asked, ['one', 'two', 'three']);
    });
  });

  group('draft as text (text / defaultText / onTextChange)', () {
    test('(a) controlled with a signal written in onTextChange', () {
      final text = signal('hi');
      final c = _c(InputMessageInputs(text: text, onTextChange: (next, _) => text.value = next));
      expect(c.text.peek(), 'hi');
      c.requestText('hello');
      expect(text.peek(), 'hello');
      text.value = 'app';
      expect(c.text.peek(), 'app');
    });

    test('(b) controlled read-only is asked and stays put', () {
      final source = signal('hi');
      final asked = <String>[];
      final c = _c(InputMessageInputs(text: computed(() => source.value), onTextChange: (n, _) => asked.add(n)));
      c.requestText('hello');
      expect(asked, ['hello']);
      expect(c.text.peek(), 'hi');
    });

    test('(c) uncontrolled: defaultText starts it; cancel and override', () {
      var mode = 'pass';
      final c = _c(
        InputMessageInputs(
          defaultText: 'start',
          onTextChange: (next, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override('clamped');
          },
        ),
      );
      expect(c.text.peek(), 'start');
      c.requestText('one');
      expect(c.text.peek(), 'one');
      mode = 'cancel';
      expect(c.requestText('two'), ChangeOutcome.canceled);
      expect(c.text.peek(), 'one');
      mode = 'override';
      c.requestText('three');
      expect(c.text.peek(), 'clamped');
    });

    test('a value and a text channel together is an error', () {
      expect(
        () => InputMessageInputs(value: signal(TokenValue.empty), text: signal('')),
        throwsA(isA<AssertionError>()),
      );
    });
  });

  group('queue (queue / defaultQueue / onQueueChange)', () {
    test('(a) controlled with a signal written in onQueueChange', () {
      final queue = signal(const <QueuedMessage>[_a]);
      final c = _c(InputMessageInputs(queue: queue, onQueueChange: (next, _) => queue.value = next));
      c.requestQueue([_a, _b]);
      expect(queue.peek(), [_a, _b]);
      expect(c.queue.peek(), [_a, _b]);
    });

    test('(b) controlled read-only is asked and stays put', () {
      final source = signal(const <QueuedMessage>[_a]);
      final asked = <int>[];
      final c = _c(
        InputMessageInputs(queue: computed(() => source.value), onQueueChange: (n, _) => asked.add(n.length)),
      );
      c.requestQueue([_a, _b]);
      expect(asked, [2]);
      expect(c.queue.peek(), [_a]);
    });

    test('(c) uncontrolled: defaultQueue starts it; cancel and override', () {
      var mode = 'pass';
      final c = _c(
        InputMessageInputs(
          defaultQueue: const [_a],
          queueEnabled: true,
          onQueueChange: (next, d) {
            if (mode == 'cancel') d.cancel();
            if (mode == 'override') d.override(const [_b]);
          },
        ),
      );
      expect(c.queue.peek(), [_a]);
      c.requestQueue([_a, _b]);
      expect(c.queue.peek(), [_a, _b]);
      mode = 'cancel';
      expect(c.requestQueue([_b]), ChangeOutcome.canceled);
      expect(c.queue.peek(), [_a, _b]);
      mode = 'override';
      c.requestQueue([_a]);
      expect(c.queue.peek(), [_b]);
    });
  });

  group('files (files / defaultFiles / onFilesChange)', () {
    test('(a) controlled with a signal written in onFilesChange', () {
      final files = signal(const <GlazeFile>[]);
      final c = _c(InputMessageInputs(files: files, attachments: true, onFilesChange: (next, _) => files.value = next));
      c.attachments.requestFiles([_f1]);
      expect(files.peek(), [_f1]);
      expect(c.files.peek(), [_f1]);
    });

    test('(b) controlled read-only is asked and stays put', () {
      final source = signal(const <GlazeFile>[]);
      final asked = <int>[];
      final c = _c(
        InputMessageInputs(
          files: computed(() => source.value),
          attachments: true,
          onFilesChange: (n, _) => asked.add(n.length),
        ),
      );
      c.attachments.requestFiles([_f1]);
      expect(asked, [1]);
      expect(c.files.peek(), isEmpty);
    });

    test('(c) uncontrolled: defaultFiles starts it; the callback can cancel', () {
      var cancel = false;
      final c = _c(
        InputMessageInputs(
          defaultFiles: const [_f1],
          attachments: true,
          onFilesChange: (next, d) {
            if (cancel) d.cancel();
          },
        ),
      );
      expect(c.files.peek(), [_f1]);
      c.attachments.requestFiles([]);
      expect(c.files.peek(), isEmpty);
      cancel = true;
      expect(c.attachments.requestFiles([_f1]), ChangeOutcome.canceled);
      expect(c.files.peek(), isEmpty);
    });
  });
}
