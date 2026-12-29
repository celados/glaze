// The token input's deletion policies, pending tokens and the drop hooks, in
// the behavior layer (no widgets): `tokenDeletion` (UI SDK
// `token-input-editing.ts` `removeToken`), `updateToken` and `insert` with a
// resolve (`token-input-api.ts`), the menu's status (`trigger-menu-api.ts`
// `statusMessage`), moving a token, dropped text, the rich clipboard's html.
import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const _alpha = Token(id: 'a', type: 'node', value: 'n1', label: 'Alpha', data: {'trigger': '@'});
const _beta = Token(id: 'b', type: 'node', value: 'n2', label: 'Beta', data: {'trigger': '@'});

TokenValue _v(List<Object> segments) => TokenValue.of(segments);

({InputMessageController c, Signal<TokenValue> value, Signal<InputMessageInputs> inputs}) _rig([
  List<Object> initial = const [],
  List<GlazeTrigger> triggers = const [],
]) {
  final value = signal(_v(initial));
  final inputs = signal(InputMessageInputs(value: value, onValueChange: (v, _) => value.value = v, triggers: triggers));
  return (c: InputMessageController(inputs: inputs), value: value, inputs: inputs);
}

void main() {
  group('planDeletion with a tokenDeletion policy', () {
    final value = _v(['a ', _alpha, ' b']);

    test('whole removes the token in one press', () {
      final plan = planDeletion(value, caretAt(3), DeleteUnit.character, forward: false)!;
      expect((plan.range, plan.replacement, plan.armed), ((start: 2, end: 3), '', null));
    });

    test('select: the first press arms the token and removes nothing, the second removes it', () {
      final first = planDeletion(
        value,
        caretAt(3),
        DeleteUnit.character,
        forward: false,
        policy: TokenDeletion.select,
      )!;
      expect((first.range, first.armed), ((start: 2, end: 3), 'a'));
      final second = planDeletion(
        value,
        caretAt(3),
        DeleteUnit.character,
        forward: false,
        policy: TokenDeletion.select,
        armed: 'a',
      )!;
      expect((second.range, second.armed, second.replacement), ((start: 2, end: 3), null, ''));
    });

    test('select: another token, or none, arms again', () {
      final two = _v([_alpha, _beta]);
      final plan = planDeletion(
        two,
        caretAt(2),
        DeleteUnit.character,
        forward: false,
        policy: TokenDeletion.select,
        armed: 'a',
      )!;
      expect(plan.armed, 'b');
    });

    test('select: a word deletion takes a token as it does a character; a line deletion and a selection never arm', () {
      final word = planDeletion(value, caretAt(3), DeleteUnit.word, forward: false, policy: TokenDeletion.select)!;
      expect(word.armed, 'a');
      final line = planDeletion(value, caretAt(3), DeleteUnit.line, forward: false, policy: TokenDeletion.select)!;
      expect((line.armed, line.range), (null, (start: 0, end: 3)));
      final selection = planDeletion(
        value,
        (start: 1, end: 4),
        DeleteUnit.character,
        forward: false,
        policy: TokenDeletion.select,
      )!;
      expect((selection.armed, selection.range), (null, (start: 1, end: 4)));
    });

    test('revert: the token becomes its trigger and label as text', () {
      final plan = planDeletion(value, caretAt(3), DeleteUnit.character, forward: false, policy: TokenDeletion.revert)!;
      expect((plan.range, plan.replacement, plan.armed), ((start: 2, end: 3), '@Alpha', null));
      final applied = value.replaceRange(plan.range, TokenValue.text(plan.replacement));
      expect(applied.segments, ['a @Alpha b']);
    });
  });

  group('moving a token', () {
    final value = _v([_alpha, ' and ', _beta, ' end']);

    test('forward: the token leaves and enters at the shifted offset', () {
      final plan = planMove(value, 0, 11)!;
      expect(plan.value.segments, [' and ', _beta, ' end', _alpha]);
      expect(plan.caret, 11);
    });

    test('backward', () {
      final plan = planMove(value, 6, 0)!;
      expect(plan.value.segments, [_beta, _alpha, ' and  end']);
      expect(plan.caret, 1);
    });

    test('onto its own place, or the offset after it, changes nothing', () {
      expect(planMove(value, 0, 0), isNull);
      expect(planMove(value, 0, 1), isNull);
      expect(planMove(value, 6, 6), isNull);
      expect(planMove(value, 6, 7), isNull);
      expect(planMove(value, 6, 5), isNotNull);
    });

    test('not a token: nothing', () => expect(planMove(value, 1, 5), isNull));
  });

  group('the rich clipboard\'s html', () {
    test('the codec text rides in an attribute, escaped, and comes back', () {
      const codec = 'say "hi" <b> & [@A](node:n1)';
      final html = richClipboardHtml(codec, 'say "hi" <b> & @A');
      expect(html, startsWith('<span data-ui-tokens="'));
      expect(html, isNot(contains('<b>')));
      expect(codecTextOfHtml(html), codec);
    });

    test('other html carries no tokens', () {
      expect(codecTextOfHtml('<p>hello</p>'), isNull);
      expect(codecTextOfHtml(null), isNull);
    });
  });

  group('history', () {
    test('mapValues rewrites every step without adding one', () {
      final history = TokenHistory(TokenValue.empty);
      history.record(_v([_alpha]), group: null);
      history.record(_v([_alpha, ' x']));
      history.mapValues(
        (v) => TokenValue.of([for (final s in v.segments) s is Token ? s.copyWith(label: 'Z') : s]),
        current: _v([_alpha.copyWith(label: 'Z'), ' x']),
      );
      expect((history.undo()!.value.segments.single as Token).label, 'Z');
      expect(history.undo()!.value, TokenValue.empty);
      expect(history.undo(), isNull);
    });
  });

  group('updateToken and insert with a resolve', () {
    test('a pending token is inserted at once, settles with the patch, and says it is ready', () async {
      final r = _rig(['see ']);
      final done = Completer<TokenPatch?>();
      final out = r.c.insert(_beta, range: caretAt(4), resolve: done.future);
      expect(out.outcome, ChangeOutcome.committed);
      expect(r.value.peek().tokens.single.status, TokenStatus.pending);
      expect(r.value.peek().segments, ['see ', r.value.peek().tokens.single, ' ']);
      expect(r.c.announcement.peek(), 'Inserted node, loading Beta');
      done.complete(const TokenPatch(label: 'Beta 2'));
      await Future<void>.value();
      await Future<void>.value();
      expect(r.value.peek().tokens.single.status, isNull);
      expect(r.value.peek().tokens.single.label, 'Beta 2');
      expect(r.c.announcement.peek(), contains('Beta 2 ready'));
    });

    test('a resolve that gives unresolved keeps the token needing the user, and is not "ready"', () async {
      final r = _rig();
      final done = Completer<TokenPatch?>();
      r.c.insert(_beta, resolve: done.future);
      done.complete(const TokenPatch(status: TokenStatus.unresolved));
      await Future<void>.value();
      await Future<void>.value();
      expect(r.value.peek().tokens.single.status, TokenStatus.unresolved);
      expect(r.c.announcement.peek(), isNot(contains('ready')));
    });

    test('a failure removes the token with no step of its own, and says so', () async {
      final r = _rig(['a ']);
      final done = Completer<TokenPatch?>();
      r.c.insert(_beta, range: caretAt(2), resolve: done.future);
      expect(r.c.canUndo, isTrue);
      done.completeError(StateError('x'));
      await Future<void>.value();
      await Future<void>.value();
      expect(r.value.peek().tokens, isEmpty);
      expect(r.c.announcement.peek(), contains("Couldn't add Beta"));
      // The history has no trace of the token either: undoing reaches the start.
      r.c.undo();
      expect(r.value.peek().tokens, isEmpty);
    });

    test('an answer after dispose writes nothing', () async {
      final r = _rig();
      final done = Completer<TokenPatch?>();
      r.c.insert(_beta, resolve: done.future);
      r.c.dispose();
      done.complete(const TokenPatch(label: 'late'));
      await Future<void>.value();
      await Future<void>.value();
      expect(r.value.peek().tokens.single.label, 'Beta');
    });

    test('updateToken: history too, no step; false for nothing to do', () {
      final r = _rig([_alpha, ' x']);
      r.c.editValue(_v([_alpha, ' xy']));
      expect(r.c.updateToken('a', const TokenPatch(label: 'A2')), isTrue);
      expect(r.value.peek().tokens.single.label, 'A2');
      expect(r.c.updateToken('a', const TokenPatch(label: 'A2')), isFalse);
      expect(r.c.updateToken('nope', const TokenPatch(label: 'A3')), isFalse);
      r.c.undo();
      expect(r.value.peek().tokens.single.label, 'A2', reason: 'the step before has the new label too');
    });

    test('insert places text and tokens: at the caret, at the end, a space after a token unless one follows', () {
      final r = _rig(['ab']);
      r.c.reportSelection(caretAt(1));
      r.c.insert('X');
      expect(r.value.peek().offsetText, 'aXb');
      r.c.insert(_beta, range: caretAt(3));
      expect(r.value.peek().segments, ['aXb', r.value.peek().tokens.single, ' ']);
      final r2 = _rig(['a b']);
      r2.c.insert(_beta, range: caretAt(1));
      expect(r2.value.peek().segments, ['a', r2.value.peek().tokens.single, ' b'], reason: 'white space follows');
    });
  });

  group('dropText and dragData', () {
    test('tokens come back as tokens with fresh ids and the trigger\'s glyph, at the offset, one undo step', () {
      const trigger = GlazeTrigger(
        char: '@',
        type: 'node',
        items: [TriggerCandidate(value: 'n2', label: 'Beta')],
      );
      final r = _rig(['a b'], [trigger]);
      final result = r.c.dropText('x [@Beta](node:n2)', offset: 2);
      expect(result.outcome, ChangeOutcome.committed);
      expect(result.selection, caretAt(2 + 3));
      final token = r.value.peek().tokens.single;
      expect(token.id, isNot('b'));
      expect((token.label, token.trigger), ('Beta', '@'));
      expect(r.value.peek().segments, ['a x ', token, 'b']);
      r.c.undo();
      expect(r.value.peek().segments, ['a b']);
    });

    test('the end without an offset or a caret; nothing for empty text', () {
      final r = _rig(['ab']);
      r.c.dropText('Z');
      expect(r.value.peek().offsetText, 'abZ');
      expect(r.c.dropText('').outcome, ChangeOutcome.canceled);
    });

    test('dragData is the token\'s codec text, or its label with copy: label', () {
      final r = _rig([_alpha]);
      expect(r.c.dragData(_alpha), '[@Alpha](node:n1)');
      r.inputs.value = InputMessageInputs(
        value: r.value,
        onValueChange: (v, _) => r.value.value = v,
        copy: TokenCopy.label,
      );
      expect(r.c.dragData(_alpha), '@Alpha');
    });

    test('moveToken: one step, ids kept, a no-op where it is', () {
      final r = _rig([_alpha, ' and ', _beta]);
      final result = r.c.moveToken('a', 7);
      expect(result.outcome, ChangeOutcome.committed);
      expect(r.value.peek().tokens.map((t) => t.id), ['b', 'a']);
      r.c.undo();
      expect(r.value.peek().tokens.map((t) => t.id), ['a', 'b']);
      expect(r.c.moveToken('a', 1).outcome, ChangeOutcome.unchanged);
      expect(r.c.moveToken('zz', 1).outcome, ChangeOutcome.canceled);
    });
  });

  group('the menu status', () {
    const trigger = GlazeTrigger(
      char: '@',
      type: 'node',
      items: [
        TriggerCandidate(value: 'n1', label: 'Alpha'),
        TriggerCandidate(value: 'n2', label: 'Beta'),
      ],
    );

    test('the count, none, and nothing while closed', () {
      final r = _rig([], [trigger]);
      expect(r.c.mentionStatus.peek(), '');
      r.c.mentions.update('@', 1, edited: true);
      expect(r.c.mentionStatus.peek(), '2 suggestions. Up and Down to choose, Enter to insert');
      r.c.mentions.update('@al', 3, edited: true);
      expect(r.c.mentionStatus.peek(), '1 suggestion. Up and Down to choose, Enter to insert');
      r.c.mentions.update('@zz', 3, edited: true);
      expect(r.c.mentionStatus.peek(), 'No matches');
      r.c.mentions.dismiss();
      expect(r.c.mentionStatus.peek(), '');
    });

    test('no empty row: the menu closes with nothing to show, as UI SDK without an empty part', () {
      final r = _rig([], [trigger]);
      r.inputs.value = InputMessageInputs(
        value: r.value,
        onValueChange: (v, _) => r.value.value = v,
        triggers: const [trigger],
        showEmpty: false,
      );
      r.c.mentions.update('@zz', 3, edited: true);
      expect(r.c.mentions.open.peek(), isFalse);
      expect(r.c.mentionStatus.peek(), '');
    });

    test('loading says so; the localized phrases are the app\'s', () async {
      final answer = Completer<List<TriggerCandidate>>();
      final loader = GlazeTrigger.loader(char: '@', type: 'node', load: (_) => answer.future);
      final r = _rig([], [loader]);
      r.inputs.value = InputMessageInputs(
        value: r.value,
        onValueChange: (v, _) => r.value.value = v,
        triggers: [loader],
        announcements: const GlazeMentionAnnouncements(loading: '加载中', suggestions: _zh),
      );
      r.c.mentions.update('@a', 2, edited: true);
      expect(r.c.mentionStatus.peek(), '加载中');
      answer.complete(const [TriggerCandidate(value: 'a', label: 'A')]);
      await Future<void>.value();
      await Future<void>.value();
      expect(r.c.mentionStatus.peek(), '1 个');
    });

    test('removing a token says it, joined with what else was said that turn', () async {
      final r = _rig([_alpha, ' ', _beta]);
      r.c.editValue(_v([' ']));
      expect(r.c.announcement.peek(), 'Removed node Alpha. Removed node Beta');
      await Future<void>.value();
      r.c.editValue(_v([_alpha, ' ']));
      r.c.editValue(_v([' ']));
      expect(r.c.announcement.peek(), 'Removed node Alpha', reason: 'a new turn starts over');
    });
  });
}

String _zh(int n) => '$n 个';
