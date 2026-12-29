import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const _a = Token(id: 'a', type: 'node', value: 'a', label: 'Node A', data: {'trigger': '@'});
const _b = Token(id: 'b', type: 'node', value: 'b', label: 'Node B', data: {'trigger': '@'});
const _p = tokenChar;

void main() {
  group('the draft value', () {
    test('a message trims the outer white space of the whole value, dropping strings that become empty', () {
      expect(TokenValue.of(['  ', _a, '  ']).trimmed(), TokenValue.of([_a]));
      expect(TokenValue.of([' a ', _a, ' ']).trimmed().toLabel(), 'a @Node A');
    });

    test('toLabel writes each token as it shows: the trigger and the label', () {
      expect(TokenValue.of(['hi ', _a, ' and ', _b, '!']).toLabel(), 'hi @Node A and @Node B!');
    });

    test('editRegion: deleting one of two equal placeholders with the caret finds the one the caret passed', () {
      expect(editRegion('$_p$_p', _p, caret: 0), (start: 0, oldEnd: 1, newEnd: 0));
      expect(editRegion('$_p$_p', _p, caret: 1), (start: 1, oldEnd: 2, newEnd: 1));
    });

    test('a platform edit maps onto the value: typing leaves the tokens', () {
      final value = TokenValue.of(['a', _a]);
      final edit = plainEdit(value, value.offsetText, 'ax$_p', caret: 2);
      expect(edit.value, TokenValue.of(['ax', _a]));
    });

    test('an inserted placeholder has no token and is stripped', () {
      final edit = plainEdit(TokenValue.text('ab'), 'ab', 'a${_p}b', caret: 2);
      expect(edit.value, TokenValue.text('ab'));
      expect(edit.stripped, 1);
    });

    test('replacing a selection that holds a token removes it', () {
      final value = TokenValue.of(['a', _a, ' b']);
      expect(plainEdit(value, value.offsetText, 'Xb').value, TokenValue.text('Xb'));
    });
  });

  group('composer controller', () {
    final nodes = GlazeTrigger(
      char: '@',
      type: 'node',
      items: const [
        TriggerCandidate(value: 'a', label: 'Node A'),
        TriggerCandidate(value: 'b', label: 'Node B'),
      ],
    );

    InputMessageController make(Signal<String> text, {List<InputMessageSend>? sent}) {
      final inputs = signal(
        InputMessageInputs(
          text: text,
          onTextChange: (v, _) => text.value = v,
          triggers: [nodes],
          onSend: (m, _) => sent?.add(m),
        ),
      );
      return InputMessageController(inputs: inputs);
    }

    test('insertToken replaces the range, adds a space, and send carries text and parts', () {
      final text = signal('hi @no');
      final sent = <InputMessageSend>[];
      final c = make(text, sent: sent);
      c.insertToken(nodes, nodes.items!.first, start: 3, end: 6);
      // With triggers the text is the codec's.
      expect(text.peek(), 'hi [@Node A](node:a) ');
      expect(c.draft.peek().tokens.single.label, 'Node A');
      c.submit();
      expect(sent.single.text, 'hi @Node A');
      expect(sent.single.parts.segments.first, 'hi ');
      expect((sent.single.parts.segments[1] as Token).value, 'a');
    });

    test('a queued message keeps its parts through dispatch and edit', () {
      final text = signal('');
      final queue = signal(const <QueuedMessage>[]);
      final status = signal(InputMessageStatus.streaming);
      final sent = <InputMessageSend>[];
      final inputs = signal(
        InputMessageInputs(
          text: text,
          onTextChange: (v, _) => text.value = v,
          queue: queue,
          onQueueChange: (v, _) => queue.value = v,
          queueEnabled: true,
          status: status,
          triggers: [nodes],
          onSend: (m, _) => sent.add(m),
        ),
      );
      final c = InputMessageController(inputs: inputs);
      c.insertToken(nodes, nodes.items!.last);
      c.submit();
      final item = queue.peek().single;
      expect(item.text, '@Node B');
      expect(item.parts.segments.single, isA<Token>());
      c.editQueued(item.id);
      expect(text.peek(), '[@Node B](node:b)');
      expect(c.draft.peek().tokens.single.value, 'b');
      c.submit();
      status.value = InputMessageStatus.idle;
      c.statusChanged(InputMessageStatus.streaming);
      c.statusChanged(InputMessageStatus.idle);
      expect(sent.single.parts.segments.single, isA<Token>());
      expect(sent.single.queuedId, isNotNull);
    });

    test('the agent action inserts a token by value', () {
      final text = signal('see');
      final c = make(text);
      final action = InputMessageController.agentActions.firstWhere((a) => a.id == 'insertToken');
      expect(action.enabled!(c), isTrue);
      c.insertToken(nodes, nodes.items!.first);
      expect(text.peek(), 'see [@Node A](node:a) ');
    });
  });

  group('attachment count label', () {
    test('defaults to English and takes the app\'s formatter', () {
      const q = QueuedMessage(
        id: 'x',
        text: '',
        files: [GlazeFile(name: 'a.png', size: 1)],
      );
      expect(q.label, '1 attachment');
      expect(q.labelWith((n) => '$n 个附件'), '1 个附件');
      expect(const QueuedMessage(id: 'y', text: 'hello').labelWith((n) => 'x'), 'hello');
    });
  });
}
