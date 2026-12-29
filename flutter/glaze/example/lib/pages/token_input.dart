import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The Token input gallery page: the states, email validation with a message,
/// a max, non-string tokens and many tokens wrapping.
class TokenInputPage extends StatefulWidget {
  const TokenInputPage({super.key});
  @override
  State<TokenInputPage> createState() => _TokenInputPageState();
}

class _TokenInputPageState extends State<TokenInputPage> {
  final _tags = signal(['design', 'flutter'], name: 'gallery.tokens.tags');
  final _targets = signal(['routes.ts', 'README.md'], name: 'gallery.tokens.targets');
  final _emails = signal(<String>[], name: 'gallery.tokens.emails');
  final _emailDraft = signal('', name: 'gallery.tokens.emailDraft');
  final _emailError = signal<String?>(null, name: 'gallery.tokens.emailError');
  final _limited = signal(['a', 'b'], name: 'gallery.tokens.limited');
  final _ports = signal(<int>[80, 443], name: 'gallery.tokens.ports');
  final _many = signal([
    'design',
    'flutter',
    'macOS',
    'rill',
    'glaze',
    'wall',
    'composer',
    'a-rather-long-tag',
    '日本語',
    'ok',
    'tokens',
    'wrapping',
    'rows',
    'scroll',
    'after',
    'eight',
    'rows',
    'of',
    'chips',
    'x',
    'y',
    'z',
  ], name: 'gallery.tokens.many');
  final _fixed = signal(['design', 'flutter'], name: 'gallery.tokens.fixed');
  final _on = Readable.constant(true);
  final _fieldTags = signal(<String>[], name: 'gallery.tokens.fieldTags');

  late final Computed<bool> _emailInvalid = computed(
    () => _emailError.value != null,
    name: 'gallery.tokens.emailInvalid',
  );
  late final Computed<String?> _fieldError = computed(
    () => _fieldTags.value.length > 3 ? 'Use at most 3 tags.' : null,
    name: 'gallery.tokens.fieldError',
  );

  static final _email = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

  @override
  Widget build(BuildContext context) {
    return GalleryPage(
      intro: 'Free-text entries turned into removable tokens. Enter or comma adds; Backspace selects, then removes.',
      children: [
        Section('Basics', [
          Case('Empty', GlazeTokenInput<String>(placeholder: 'Add a tag', semanticLabel: 'Empty'), half: true),
          Case(
            'Tags',
            GlazeTokenInput<String>(
              value: _tags,
              onValueChange: (v, _) => _tags.value = v,
              placeholder: 'Add a tag',
              semanticLabel: 'Tags',
            ),
            half: true,
          ),
          Case(
            'Targets attached to a message',
            GlazeTokenInput<String>(
              value: _targets,
              onValueChange: (v, _) => _targets.value = v,
              placeholder: 'Attach a target',
              semanticLabel: 'Targets',
            ),
            half: true,
          ),
          Case(
            'Non-string tokens (ports)',
            GlazeTokenInput<int>(
              value: _ports,
              onValueChange: (v, _) => _ports.value = v,
              parse: int.tryParse,
              tokenLabel: (n) => ':$n',
              placeholder: 'Add a port',
              semanticLabel: 'Ports',
            ),
            half: true,
          ),
        ]),
        Section('Limits and validation', [
          Case(
            'Emails only',
            DemoColumn(
              spacing: context.glaze.spacing.space1,
              children: [
                GlazeTokenInput<String>(
                  value: _emails,
                  inputValue: _emailDraft,
                  onInputValueChange: (v, _) => _emailDraft.value = v,
                  placeholder: 'name@example.com',
                  parse: (s) => _email.hasMatch(s) ? s : null,
                  invalid: _emailInvalid,
                  onRejected: (draft) => _emailError.value = '"$draft" is not an email address.',
                  onValueChange: (v, _) {
                    _emails.value = v;
                    _emailError.value = null;
                  },
                  semanticLabel: 'Emails',
                ),
                Reactive(
                  builder: (context) => Text(
                    _emailError.value ?? ' ',
                    style: context.glaze.text.caption.copyWith(color: context.glaze.danger.text),
                  ),
                ),
              ],
            ),
            description: 'A rejected draft stays in the box.',
          ),
          Case(
            'At most 3 tokens',
            GlazeTokenInput<String>(
              value: _limited,
              onValueChange: (v, _) => _limited.value = v,
              maxTokens: 3,
              placeholder: 'Full after three',
              semanticLabel: 'Limited',
            ),
            half: true,
          ),
          Case(
            'Many tokens',
            GlazeTokenInput<String>(
              value: _many,
              onValueChange: (v, _) => _many.value = v,
              placeholder: 'Add a tag',
              semanticLabel: 'Many',
            ),
            description: 'They wrap, then scroll after eight rows.',
            half: true,
          ),
        ]),
        Section('States', [
          Case(
            'Disabled',
            GlazeTokenInput<String>(
              value: _fixed,
              onValueChange: (v, _) => _fixed.value = v,
              disabled: _on,
              semanticLabel: 'Disabled',
            ),
            half: true,
          ),
          Case(
            'Read-only',
            GlazeTokenInput<String>(
              value: _fixed,
              onValueChange: (v, _) => _fixed.value = v,
              readOnly: _on,
              semanticLabel: 'Read-only',
            ),
            half: true,
          ),
          Case(
            'Invalid',
            GlazeTokenInput<String>(
              value: _fixed,
              onValueChange: (v, _) => _fixed.value = v,
              invalid: _on,
              semanticLabel: 'Invalid',
            ),
            half: true,
          ),
          Case(
            'In a field',
            GlazeField(
              label: 'Tags',
              description: 'Press Enter or type a comma to add.',
              error: _fieldError,
              control: (context, c) => GlazeTokenInput<String>(
                value: _fieldTags,
                onValueChange: (v, _) => _fieldTags.value = v,
                placeholder: 'Add a tag',
                invalid: c.invalid,
                disabled: c.disabled,
                focusNode: c.focusNode,
                semanticLabel: c.semanticLabel,
                semanticHint: c.semanticHint,
                isRequired: c.isRequired,
              ),
            ),
            description: 'Label, description, live error.',
          ),
        ]),
      ],
    );
  }
}
