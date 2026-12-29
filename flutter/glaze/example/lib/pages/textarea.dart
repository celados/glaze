import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The Textarea gallery page: an app's conversation composer (Enter sends,
/// Shift+Enter adds a line, grows to a max height then scrolls), the states,
/// CJK and a textarea in a Field.
class TextareaPage extends StatefulWidget {
  const TextareaPage({super.key});
  @override
  State<TextareaPage> createState() => _TextareaPageState();
}

class _TextareaPageState extends State<TextareaPage> {
  final _draft = signal('', name: 'gallery.textarea.draft');
  final _sent = signal(<String>[], name: 'gallery.textarea.sent');
  final _notes = signal('One line.\nTwo lines.\nThree lines.', name: 'gallery.textarea.notes');
  final _long = signal(List.generate(14, (i) => 'Line ${i + 1}').join('\n'), name: 'gallery.textarea.long');
  final _cjk = signal('你好，世界。\n在 Acme 里写一条消息。', name: 'gallery.textarea.cjk');
  final _bad = signal('This message is far too long to send.', name: 'gallery.textarea.bad');
  final _locked = signal('Managed by your organization.', name: 'gallery.textarea.locked');
  final _bio = signal('', name: 'gallery.textarea.bio');
  final _on = Readable.constant(true);

  late final Computed<String?> _bioError = computed(
    () => _bio.value.length > 80 ? 'Keep it under 80 characters.' : null,
    name: 'gallery.textarea.bioError',
  );

  void _send(String text) {
    final message = text.trim();
    if (message.isEmpty) return;
    _sent.value = [..._sent.peek(), message];
    _draft.value = '';
  }

  @override
  Widget build(BuildContext context) {
    final t = context.glaze;
    return GalleryPage(
      intro: 'A multi-line text box that grows with its text, up to a limit. Enter adds a line unless it sends.',
      children: [
        Section('Composer', [
          Case(
            'Send on Enter',
            DemoColumn(
              spacing: t.spacing.space2,
              children: [
                Reactive(builder: (context) => _SentLines(sent: _sent.value)),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  spacing: t.spacing.space2,
                  children: [
                    Expanded(
                      child: GlazeTextarea(
                        value: _draft,
                        onValueChange: (v, _) => _draft.value = v,
                        placeholder: 'Message Acme',
                        maxLines: 6,
                        submitOnEnter: true,
                        onSubmit: _send,
                        semanticLabel: 'Message',
                      ),
                    ),
                    GlazeButton.icon(
                      icon: iconArrowUp,
                      semanticLabel: 'Send',
                      variant: GlazeButtonVariant.primary,
                      onPressed: () => _send(_draft.peek()),
                    ),
                  ],
                ),
              ],
            ),
            description: 'Enter sends, Shift+Enter adds a line; grows to 6 lines then scrolls.',
          ),
        ]),
        Section('Sizing', [
          const Case('Rest, one line', GlazeTextarea(semanticLabel: 'Rest'), half: true),
          const Case('Placeholder', GlazeTextarea(placeholder: 'Write a note', semanticLabel: 'Notes'), half: true),
          Case(
            'Grows up to 5 lines',
            GlazeTextarea(
              value: _notes,
              onValueChange: (v, _) => _notes.value = v,
              maxLines: 5,
              semanticLabel: 'Notes',
            ),
            description: 'Enter adds a line (the default).',
            half: true,
          ),
          const Case(
            'Min 3 lines',
            GlazeTextarea(minLines: 3, placeholder: 'Three lines tall', semanticLabel: 'Tall'),
            half: true,
          ),
          Case(
            'Max height',
            GlazeTextarea(value: _long, onValueChange: (v, _) => _long.value = v, maxLines: 4, semanticLabel: 'Long'),
            description: 'Then it scrolls inside.',
            half: true,
          ),
          const Case(
            'Max length 20',
            GlazeTextarea(maxLength: 20, placeholder: '20 characters', semanticLabel: 'Capped'),
            half: true,
          ),
        ]),
        Section('States', [
          Case(
            'CJK, IME',
            GlazeTextarea(
              value: _cjk,
              onValueChange: (v, _) => _cjk.value = v,
              placeholder: '给 Acme 发消息',
              submitOnEnter: true,
              onSubmit: (_) {},
              semanticLabel: 'CJK',
            ),
            description: 'Enter confirms the composition.',
            half: true,
          ),
          Case(
            'Disabled',
            GlazeTextarea(
              value: _locked,
              onValueChange: (v, _) => _locked.value = v,
              disabled: _on,
              semanticLabel: 'Disabled',
            ),
            half: true,
          ),
          Case(
            'Read-only',
            GlazeTextarea(
              value: _locked,
              onValueChange: (v, _) => _locked.value = v,
              readOnly: _on,
              semanticLabel: 'Read-only',
            ),
            half: true,
          ),
          Case(
            'Invalid',
            GlazeTextarea(value: _bad, onValueChange: (v, _) => _bad.value = v, invalid: _on, semanticLabel: 'Invalid'),
            half: true,
          ),
        ]),
        Section('In a field', [
          Case(
            'Label, description, live error',
            GlazeField(
              label: 'About you',
              description: 'Shown on your profile.',
              error: _bioError,
              control: (context, c) => GlazeTextarea(
                value: _bio,
                onValueChange: (v, _) => _bio.value = v,
                placeholder: 'A sentence or two',
                minLines: 3,
                invalid: c.invalid,
                disabled: c.disabled,
                focusNode: c.focusNode,
                semanticLabel: c.semanticLabel,
                semanticHint: c.semanticHint,
                isRequired: c.isRequired,
              ),
            ),
          ),
        ]),
      ],
    );
  }
}

/// The messages the composer sent, one muted line each.
class _SentLines extends StatelessWidget {
  const _SentLines({required this.sent});
  final List<String> sent;
  @override
  Widget build(BuildContext context) =>
      DemoColumn(spacing: context.glaze.spacing.space1, children: [for (final m in sent) Note(m)]);
}
