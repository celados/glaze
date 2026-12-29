// The inputs controllers without a widget: Switch, Radio group, Input, Token
// input, OTP input, File input and the Field's validity.
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

const _png = GlazeFile(name: 'a.png', size: 100, mimeType: 'image/png');
const _txt = GlazeFile(name: 'b.txt', size: 50, mimeType: 'text/plain');
const _big = GlazeFile(name: 'big.png', size: 9000, mimeType: 'image/png');

void main() {
  group('SwitchController', () {
    test('a press asks with reason press; cancel keeps, override writes another (uncontrolled)', () {
      final seen = <(bool, SwitchChangeReason, ChangeSource)>[];
      GlazeChangeCallback<bool, SwitchChangeReason>? cb;
      final c = SwitchController(inputs: Readable.constant(SwitchInputs(onCheckedChange: (n, d) => cb!(n, d))));
      cb = (n, d) => seen.add((n, d.reason, d.source));
      expect(c.toggle(source: ChangeSource.keyboard), ChangeOutcome.committed);
      expect(c.checked.peek(), isTrue);
      expect(seen, [(true, SwitchChangeReason.press, ChangeSource.keyboard)]);
      cb = (n, d) => d.cancel();
      expect(c.toggle(), ChangeOutcome.canceled);
      expect(c.checked.peek(), isTrue);
      cb = (n, d) => d.override(true);
      expect(c.toggle(), ChangeOutcome.overridden);
      expect(c.checked.peek(), isTrue);
    });

    test('controlled: a signal written in the callback follows; a callback that does not write leaves it put', () {
      final on = signal(false);
      var write = true;
      final c = SwitchController(
        inputs: Readable.constant(
          SwitchInputs(
            checked: on,
            onCheckedChange: (n, d) {
              if (write) on.value = n;
            },
          ),
        ),
      );
      expect(c.toggle(), ChangeOutcome.committed);
      expect(on.peek(), isTrue);
      write = false;
      expect(c.toggle(), ChangeOutcome.committed, reason: 'asked and not canceled');
      expect(on.peek(), isTrue, reason: 'the controller never writes the app\'s signal');
      expect(c.checked.peek(), isTrue);
    });

    test('a write to the signal is followed and never reported; disabled writes nothing', () {
      final on = signal(false);
      final off = signal(false);
      var calls = 0;
      final c = SwitchController(
        inputs: Readable.constant(SwitchInputs(checked: on, onCheckedChange: (_, _) => calls++, disabled: off)),
      );
      on.value = true;
      expect(c.checked.peek(), isTrue);
      expect(calls, 0);
      off.value = true;
      expect(c.toggle(), ChangeOutcome.canceled);
      expect(on.peek(), isTrue);
      expect(calls, 0);
    });

    test('its own state seeds from initial', () {
      final c = SwitchController(inputs: Readable.constant(const SwitchInputs()), initial: true);
      expect(c.checked.peek(), isTrue);
      c.toggle();
      expect(c.checked.peek(), isFalse);
    });

    test('toggle is an agent action that runs through the funnel with source agent', () {
      final on = signal(false);
      final sources = <ChangeSource>[];
      final c = SwitchController(
        inputs: Readable.constant(
          SwitchInputs(
            checked: on,
            onCheckedChange: (n, d) {
              sources.add(d.source);
              on.value = n;
            },
          ),
        ),
      );
      final target = AgentTarget.of(c, kind: 'switch', actions: SwitchController.agentActions);
      target.call('toggle');
      expect(on.peek(), isTrue);
      expect(sources, [ChangeSource.agent]);
    });
  });

  group('RadioGroupController', () {
    late Signal<String?> value;
    late Signal<bool> bOff;
    late List<(String?, RadioChangeReason)> seen;
    late RadioGroupController<String> c;

    setUp(() {
      value = signal('a');
      bOff = signal(true);
      seen = [];
      c = RadioGroupController<String>(
        inputs: Readable.constant(
          RadioGroupInputs<String>(
            options: [
              const RadioOption('a', 'Alpha'),
              RadioOption('b', 'Beta', disabled: bOff),
              const RadioOption('c', 'Gamma'),
            ],
            value: value,
            onValueChange: (n, d) {
              seen.add((n, d.reason));
              if (!d.canceled) value.value = n;
            },
          ),
        ),
      );
    });

    test('presses and arrows ask with their reasons; a disabled radio is never checked', () {
      c.requestIndex(2, reason: RadioChangeReason.itemPress, source: ChangeSource.mouse);
      c.requestIndex(0, reason: RadioChangeReason.listNavigation, source: ChangeSource.keyboard);
      expect(
        c.requestIndex(1, reason: RadioChangeReason.itemPress, source: ChangeSource.mouse),
        ChangeOutcome.canceled,
      );
      expect(seen, [('c', RadioChangeReason.itemPress), ('a', RadioChangeReason.listNavigation)]);
      expect(value.peek(), 'a');
      bOff.value = false;
      c.requestIndex(1, reason: RadioChangeReason.itemPress, source: ChangeSource.mouse);
      expect(value.peek(), 'b');
    });

    test('the tab stop is the checked enabled radio, else the first enabled one', () {
      expect(c.tabStop.peek(), 0);
      value.value = 'c';
      expect(c.tabStop.peek(), 2);
      value.value = 'b';
      expect(c.selectedIndex.peek(), 1);
      expect(c.tabStop.peek(), 0, reason: 'the checked radio is disabled');
      value.value = null;
      expect(c.selectedIndex.peek(), isNull);
    });

    test('select by label through the funnel; an unknown or disabled label is an error', () {
      final target = AgentTarget.of(c, kind: 'radio-group', actions: RadioGroupController.agentActions<String>());
      target.call('select', {'label': 'Gamma'});
      expect(value.peek(), 'c');
      expect(seen.single.$2, RadioChangeReason.imperative);
      expect(() => target.call('select', {'label': 'Beta'}), throwsA(isA<AgentCallError>()));
      expect(() => target.call('select', {'label': 'Nope'}), throwsA(isA<AgentCallError>()));
      expect(() => target.call('select'), throwsA(isA<AgentCallError>()));
    });

    test('a read-only value: select by label asks (agent source) and writes nothing', () {
      final shown = computed(() => value.value);
      final seenSources = <ChangeSource>[];
      final r = RadioGroupController<String>(
        inputs: Readable.constant(
          RadioGroupInputs<String>(
            options: const [RadioOption('a', 'Alpha'), RadioOption('c', 'Gamma')],
            value: shown,
            onValueChange: (n, d) => seenSources.add(d.source),
          ),
        ),
      );
      final target = AgentTarget.of(r, kind: 'radio-group', actions: RadioGroupController.agentActions<String>());
      target.call('select', {'label': 'Gamma'});
      expect(seenSources, [ChangeSource.agent]);
      expect((value.peek(), r.value.peek()), ('a', 'a'));
      value.value = 'c';
      expect(r.value.peek(), 'c');
    });

    test('a group disabled disables every radio', () {
      final off = signal(false);
      final g = RadioGroupController<String>(
        inputs: Readable.constant(
          RadioGroupInputs<String>(options: const [RadioOption('a', 'A'), RadioOption('b', 'B')], disabled: off),
        ),
      );
      expect(
        g.requestIndex(1, reason: RadioChangeReason.itemPress, source: ChangeSource.mouse),
        ChangeOutcome.committed,
      );
      off.value = true;
      expect(
        g.requestIndex(0, reason: RadioChangeReason.itemPress, source: ChangeSource.mouse),
        ChangeOutcome.canceled,
      );
      expect(g.tabStop.peek(), isNull);
    });
  });

  group('InputController', () {
    test('reasons: input-change, clear-press, imperative; locked writes nothing', () {
      final text = signal('');
      final locked = signal(false);
      final seen = <(String, InputChangeReason)>[];
      final c = InputController(
        inputs: Readable.constant(
          InputInputs(
            value: text,
            onValueChange: (n, d) {
              text.value = n;
              seen.add((n, d.reason));
            },
            readOnly: locked,
          ),
        ),
      );
      c.requestText('hi', reason: InputChangeReason.inputChange, source: ChangeSource.keyboard);
      c.clear();
      c.requestText('x');
      expect(seen, [
        ('hi', InputChangeReason.inputChange),
        ('', InputChangeReason.clearPress),
        ('x', InputChangeReason.imperative),
      ]);
      locked.value = true;
      expect(c.requestText('y'), ChangeOutcome.canceled);
      expect(text.peek(), 'x');
    });

    test('setText and clear are agent actions', () {
      final text = signal('');
      final c = InputController(
        inputs: Readable.constant(InputInputs(value: text, onValueChange: (v, _) => text.value = v)),
      );
      final target = AgentTarget.of(c, kind: 'input', actions: InputController.agentActions);
      expect([for (final a in target.actions) (a.id, a.enabled)], [('setText', true), ('clear', false)]);
      target.call('setText', {'text': 'hello'});
      expect(text.peek(), 'hello');
      expect(target.canCall('clear'), isTrue);
      target.call('clear');
      expect(text.peek(), '');
      expect(() => target.call('setText', {'text': 3}), throwsA(isA<AgentCallError>()));
    });
  });

  group('TokenInputController', () {
    late Signal<List<String>> tokens;
    late List<(List<String>, TokenInputChangeReason)> seen;
    late List<String> rejected;
    TokenInputController<String> make({int? max, bool dup = false, bool Function(String)? validate}) {
      tokens = signal(<String>[]);
      seen = [];
      rejected = [];
      return TokenInputController<String>(
        inputs: Readable.constant(
          TokenInputInputs<String>(
            value: tokens,
            onValueChange: (n, d) {
              tokens.value = n;
              seen.add((n, d.reason));
            },
            maxTokens: max,
            allowDuplicates: dup,
            validate: validate,
            onRejected: rejected.add,
          ),
        ),
      );
    }

    test('one paste is one change; the rules refuse before the funnel and the draft stays', () {
      final c = make(max: 3);
      final r = c.addDrafts(['a', ' b ', 'a', 'c', 'd'], reason: TokenInputChangeReason.paste);
      expect(tokens.peek(), ['a', 'b', 'c']);
      expect(seen, hasLength(1));
      expect(seen.single.$2, TokenInputChangeReason.paste);
      expect(r.kept, ['a', 'd'], reason: 'a duplicate and one past the limit');
      expect(rejected, ['a', 'd']);
    });

    test('a validate gate and an empty draft', () {
      final c = make(validate: (s) => s.contains('@'));
      expect(c.addDrafts(['x']).outcome, ChangeOutcome.canceled);
      expect(c.addDrafts(['  ']).kept, isEmpty);
      expect(seen, isEmpty);
      expect(rejected, ['x']);
      c.addDrafts(['a@b']);
      expect(tokens.peek(), ['a@b']);
    });

    test('a canceled add keeps every draft', () {
      final c = TokenInputController<String>(
        inputs: Readable.constant(TokenInputInputs<String>(onValueChange: (_, d) => d.cancel())),
      );
      final r = c.addDrafts(['a', 'b']);
      expect(r.outcome, ChangeOutcome.canceled);
      expect(r.kept, ['a', 'b']);
      expect(c.tokens.peek(), isEmpty);
    });

    test('remove asks with removePress; selection roves and clears on remove', () {
      final c = make();
      tokens.value = ['a', 'b', 'c'];
      c.selectLast();
      expect(c.selected.peek(), 2);
      c.selectPrevious();
      c.selectPrevious();
      c.selectPrevious();
      expect(c.selected.peek(), 0, reason: 'stops at the first');
      c.selectNext();
      c.selectNext();
      c.selectNext();
      expect(c.selected.peek(), isNull, reason: 'past the last returns to the draft');
      c.select(1);
      c.removeAt(1);
      expect(tokens.peek(), ['a', 'c']);
      expect(seen.single.$2, TokenInputChangeReason.removePress);
      expect(c.selected.peek(), isNull);
    });

    test('locked changes nothing; add and remove are agent actions', () {
      final locked = signal(false);
      final tokens = signal(<String>['a']);
      final seen = <ChangeSource>[];
      final c = TokenInputController<String>(
        inputs: Readable.constant(
          TokenInputInputs<String>(
            value: tokens,
            onValueChange: (n, d) {
              tokens.value = n;
              seen.add(d.source);
            },
            readOnly: locked,
          ),
        ),
      );
      final target = AgentTarget.of(c, kind: 'token-input', actions: TokenInputController.agentActions<String>());
      target.call('add', {'text': 'b'});
      expect(tokens.peek(), ['a', 'b']);
      target.call('remove', {'text': 'a'});
      expect(tokens.peek(), ['b']);
      expect(seen, [ChangeSource.agent, ChangeSource.agent]);
      expect(() => target.call('remove', {'text': 'zzz'}), throwsA(isA<AgentCallError>()));
      locked.value = true;
      expect(target.canCall('add'), isFalse);
      expect(c.removeAt(0), ChangeOutcome.canceled);
    });
  });

  group('OtpInputController', () {
    late Signal<String> value;
    late List<(String, OtpChangeReason)> changes;
    late List<(String, OtpChangeReason, ChangeSource)> commits;
    late OtpInputController c;

    setUp(() {
      value = signal('');
      changes = [];
      commits = [];
      c = OtpInputController(
        inputs: Readable.constant(
          OtpInputInputs(
            length: 4,
            accepts: (ch) => RegExp('[A-Z0-9]').hasMatch(ch),
            normalize: (s) => s.toUpperCase(),
            value: value,
            onValueChange: (n, d) {
              value.value = n;
              changes.add((n, d.reason));
            },
            onValueCommit: (v, d) => commits.add((v, d.reason, d.source)),
          ),
        ),
      );
    });

    test('fit normalizes, filters and cuts', () {
      expect(c.fit('a1-b2 c3d4'), 'A1B2');
    });

    test('the commit runs when a change fills the code, again for a full replace, not for a delete', () {
      c.requestValue('123', reason: OtpChangeReason.inputChange, source: ChangeSource.keyboard);
      expect(commits, isEmpty);
      expect(c.complete.peek(), isFalse);
      c.requestValue('1234', reason: OtpChangeReason.inputChange, source: ChangeSource.keyboard);
      expect(commits, [('1234', OtpChangeReason.inputChange, ChangeSource.keyboard)]);
      expect(c.complete.peek(), isTrue);
      c.requestValue('1235', reason: OtpChangeReason.inputChange, source: ChangeSource.keyboard);
      expect(commits, hasLength(2));
      c.requestValue('123', reason: OtpChangeReason.inputChange, source: ChangeSource.keyboard);
      expect(commits, hasLength(2));
      expect(c.requestValue('123', reason: OtpChangeReason.inputChange), ChangeOutcome.unchanged);
    });

    test('a canceled change does not commit; a write to the signal neither asks nor commits', () {
      final cancel = signal(true);
      final v = signal('');
      final commits = <String>[];
      final k = OtpInputController(
        inputs: Readable.constant(
          OtpInputInputs(
            length: 2,
            accepts: (_) => true,
            value: v,
            onValueChange: (_, d) {
              if (cancel.peek()) d.cancel();
            },
            onValueCommit: (s, _) => commits.add(s),
          ),
        ),
      );
      k.requestValue('ab');
      expect(v.peek(), '');
      expect(commits, isEmpty);
      v.value = 'cd';
      expect(commits, isEmpty);
      expect(k.complete.peek(), isTrue);
    });

    test('setCode is fitted and commits with source agent; disabled is not available', () {
      final target = AgentTarget.of(c, kind: 'otp-input', actions: OtpInputController.agentActions);
      target.call('setCode', {'code': 'ab-12 99'});
      expect(value.peek(), 'AB12');
      expect(commits.single, ('AB12', OtpChangeReason.imperative, ChangeSource.agent));
      target.call('clear');
      expect(value.peek(), '');
    });
  });

  group('FileInputController', () {
    late Signal<List<GlazeFile>> files;
    late List<(String, FileInputChangeReason)> seen;
    late List<List<GlazeFileRejection>> rejected;
    FileInputController make({GlazeFileRules rules = const GlazeFileRules(multiple: true, maxSize: 1000)}) {
      files = signal(const <GlazeFile>[]);
      seen = [];
      rejected = [];
      return FileInputController(
        inputs: Readable.constant(
          FileInputInputs(
            value: files,
            rules: rules,
            onValueChange: (n, d) {
              files.value = n;
              seen.add((n.map((f) => f.name).join(','), d.reason));
            },
            onRejected: rejected.add,
          ),
        ),
      );
    }

    test('rules run before the write: a rejected file is never asked for, a batch of none asks nothing', () {
      final c = make();
      final r = c.requestAdd([_png, _big], reason: FileInputChangeReason.picker);
      expect([for (final f in files.peek()) f.name], ['a.png']);
      expect(seen, [('a.png', FileInputChangeReason.picker)]);
      expect(r.rejected.single.reasons, [GlazeFileRejectReason.fileTooLarge]);
      expect(rejected, hasLength(1));
      c.requestAdd([_big], reason: FileInputChangeReason.drop);
      expect(seen, hasLength(1), reason: 'nothing accepted, nothing asked');
      expect(rejected, hasLength(2));
    });

    test('a drop adds with its reason; cancel keeps the list', () {
      var cancel = false;
      final reasons = <FileInputChangeReason>[];
      final c = FileInputController(
        inputs: Readable.constant(
          FileInputInputs(
            rules: const GlazeFileRules(multiple: true),
            onValueChange: (_, d) {
              reasons.add(d.reason);
              if (cancel) d.cancel();
            },
          ),
        ),
      );
      c.requestAdd([_txt], reason: FileInputChangeReason.drop);
      expect(c.files.peek(), [_txt]);
      cancel = true;
      c.requestAdd([_png], reason: FileInputChangeReason.drop);
      expect(c.files.peek(), [_txt]);
      expect(reasons, [FileInputChangeReason.drop, FileInputChangeReason.drop]);
    });

    test('remove asks with remove-press; remove by name and clear are agent actions', () {
      final c = make();
      c.requestAdd([_png, _txt], reason: FileInputChangeReason.picker);
      c.removeAt(0);
      expect(seen.last, ('b.txt', FileInputChangeReason.removePress));
      c.requestAdd([_png], reason: FileInputChangeReason.picker);
      final target = AgentTarget.of(c, kind: 'file-input', actions: FileInputController.agentActions);
      target.call('remove', {'name': 'a.png'});
      expect([for (final f in files.peek()) f.name], ['b.txt']);
      expect(seen.last.$2, FileInputChangeReason.imperative);
      expect(() => target.call('remove', {'name': 'nope'}), throwsA(isA<AgentCallError>()));
      target.call('clear');
      expect(files.peek(), isEmpty);
      expect(target.canCall('remove'), isFalse);
    });

    test('disabled accepts nothing', () {
      final off = signal(true);
      final files = signal(const <GlazeFile>[]);
      final c = FileInputController(
        inputs: Readable.constant(
          FileInputInputs(value: files, onValueChange: (v, _) => files.value = v, disabled: off),
        ),
      );
      final r = c.requestAdd([_png], reason: FileInputChangeReason.drop);
      expect(r.accepted, isEmpty);
      expect(files.peek(), isEmpty);
    });
  });

  group('FieldValidity', () {
    test('invalid, valid and the hint follow the error', () {
      final error = signal<String?>(null);
      final v = FieldValidity(error: error, description: 'Your name');
      expect(v.valid.peek(), isTrue);
      expect(v.hint.peek(), 'Your name');
      error.value = 'Required';
      expect(v.invalid.peek(), isTrue);
      expect(v.valid.peek(), isFalse);
      expect(v.hint.peek(), 'Your name Required');
      error.value = '';
      expect(v.shown.peek(), isFalse);
    });

    test('no description and no error: no hint', () {
      expect(FieldValidity(error: Readable<String?>.constant(null)).hint.peek(), isNull);
    });
  });
}
