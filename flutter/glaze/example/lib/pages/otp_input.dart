import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../layout.dart';

/// The OTP input gallery page: every state, grouping and patterns, and an app's
/// first-launch pairing step (paste a code copied from mail; a check on
/// completion).
class OtpInputPage extends StatefulWidget {
  const OtpInputPage({super.key});
  @override
  State<OtpInputPage> createState() => _OtpInputPageState();
}

/// The pairing code the demo accepts.
const _pairingCode = '482915';

enum _Pairing { waiting, paired, wrong }

class _OtpInputPageState extends State<OtpInputPage> with ReactiveState<OtpInputPage> {
  final _partial = signal('48', name: 'gallery.otp.partial');
  final _full = signal('482915', name: 'gallery.otp.full');
  final _wrong = signal('000000', name: 'gallery.otp.wrong');
  final _disabled = signal('4829', name: 'gallery.otp.disabled');
  final _off = Readable.constant(true);
  final _on = Readable.constant(true);
  final _grouped = signal('', name: 'gallery.otp.grouped');
  final _recovery = signal('', name: 'gallery.otp.recovery');
  final _pin = signal('', name: 'gallery.otp.pin');
  final _pair = signal('', name: 'gallery.otp.pair');
  final _pairing = signal(_Pairing.waiting, name: 'gallery.otp.pairing');
  final _fieldCode = signal('', name: 'gallery.otp.fieldCode');

  late final Computed<String?> _pairError = computed(
    () => _pairing.value == _Pairing.wrong ? 'That code is not right. Check the email and try again.' : null,
    name: 'gallery.otp.pairError',
  );

  @override
  void initState() {
    super.initState();
    // Editing the code takes the verdict back.
    watch(() => _pair.value.length == 6, (full, _, _) {
      if (!full) _pairing.value = _Pairing.waiting;
    });
  }

  void _verify(String code) => _pairing.value = code == _pairingCode ? _Pairing.paired : _Pairing.wrong;

  @override
  Widget build(BuildContext context) {
    return GalleryPage(
      intro: 'A one-time code in separate cells: typing and pasting fill it, Backspace steps back.',
      children: [
        Section('States', [
          const Case('Empty', GlazeOtpInput(semanticLabel: 'Empty')),
          Case(
            'Partially filled',
            GlazeOtpInput(value: _partial, onValueChange: (v, _) => _partial.value = v, semanticLabel: 'Partial'),
          ),
          Case('Full', GlazeOtpInput(value: _full, onValueChange: (v, _) => _full.value = v, semanticLabel: 'Full')),
          const Case('Focused', GlazeOtpInput(autofocus: true, semanticLabel: 'Focused')),
          Case(
            'Invalid',
            GlazeOtpInput(
              value: _wrong,
              onValueChange: (v, _) => _wrong.value = v,
              invalid: _on,
              groups: const [3, 3],
              semanticLabel: 'Wrong',
            ),
            description: 'A wrong code.',
          ),
          Case(
            'Disabled',
            GlazeOtpInput(
              value: _disabled,
              onValueChange: (v, _) => _disabled.value = v,
              disabled: _off,
              groups: const [3, 3],
              semanticLabel: 'Disabled',
            ),
          ),
        ]),
        Section('Formats', [
          Case(
            'Groups of 3-3',
            GlazeOtpInput(
              value: _grouped,
              onValueChange: (v, _) => _grouped.value = v,
              groups: const [3, 3],
              semanticLabel: 'Grouped',
            ),
            description: 'Paste 123-456.',
          ),
          Case(
            'Alphanumeric, 8 characters, 4-4',
            GlazeOtpInput(
              value: _recovery,
              onValueChange: (v, _) => _recovery.value = v,
              length: 8,
              groups: const [4, 4],
              pattern: GlazeOtpPattern.alphanumeric,
              semanticLabel: 'Recovery code',
            ),
          ),
          Case(
            'Obscured PIN',
            GlazeOtpInput(
              value: _pin,
              onValueChange: (v, _) => _pin.value = v,
              length: 4,
              obscure: true,
              semanticLabel: 'PIN',
            ),
          ),
        ]),
        Section('In context', [
          Case(
            'In a field',
            GlazeField(
              label: 'Verification code',
              description: 'Sent to you by email.',
              control: (context, c) => GlazeOtpInput(
                value: _fieldCode,
                onValueChange: (v, _) => _fieldCode.value = v,
                groups: const [3, 3],
                focusNode: c.focusNode,
                invalid: c.invalid,
                disabled: c.disabled,
                semanticLabel: c.semanticLabel,
                semanticHint: c.semanticHint,
              ),
            ),
          ),
          Case('Pair this Mac', _pairingStep(context)),
        ]),
      ],
    );
  }

  Widget _pairingStep(BuildContext context) {
    final t = context.glaze;
    return DemoColumn(
      spacing: t.spacing.space3,
      children: [
        Text('Pair this Mac', style: t.text.title),
        Note('Enter the 6-digit code from the email we sent you, or paste it. Try $_pairingCode.'),
        GlazeField(
          error: _pairError,
          control: (context, c) => GlazeOtpInput(
            value: _pair,
            onValueChange: (v, _) => _pair.value = v,
            groups: const [3, 3],
            onValueCommit: (code, _) => _verify(code),
            focusNode: c.focusNode,
            invalid: c.invalid,
            disabled: c.disabled,
            semanticLabel: 'Pairing code',
            semanticHint: c.semanticHint,
          ),
        ),
        Reactive(
          builder: (context) => _pairing.value == _Pairing.paired
              ? Row(
                  spacing: t.spacing.space2,
                  children: [
                    const GlazeStatusGlyph(status: GlazeStatusGlyphStatus.success),
                    Text('Paired', style: t.text.control),
                  ],
                )
              : const SizedBox.shrink(),
        ),
      ],
    );
  }
}
