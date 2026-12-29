import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';
import 'package:rill/rill.dart';

import '../layout.dart';

/// The Field and Input gallery page: every input state, an app's History search
/// box and the Settings form with live validation.
class FieldPage extends StatefulWidget {
  const FieldPage({super.key});
  @override
  State<FieldPage> createState() => _FieldPageState();
}

class _FieldPageState extends State<FieldPage> {
  final _search = signal('东京', name: 'gallery.field.search');
  final _port = signal('7890', name: 'gallery.field.port');
  final _dns = signal('1.1.1.1', name: 'gallery.field.dns');
  final _url = signal('', name: 'gallery.field.url');
  final _password = signal('hunter2', name: 'gallery.field.password');
  final _value = signal('Hollis Grant', name: 'gallery.field.value');
  final _off = Readable.constant(true);
  final _on = Readable.constant(true);
  final _fixedDns = signal('1.1.1.1', name: 'gallery.field.fixedDns');
  final _readOnly = signal('example.com/hollis', name: 'gallery.field.readOnly');
  final _bad = signal('99999', name: 'gallery.field.bad');
  final _locked = signal('hk.example.com', name: 'gallery.field.locked');

  // Live validation: the app decides; the field only shows the message.
  late final Computed<String?> _portError = computed(() {
    final text = _port.value.trim();
    if (text.isEmpty) return 'Enter a port number.';
    final n = int.tryParse(text);
    if (n == null) return 'The port must be a number.';
    if (n < 1 || n > 65535) return 'The port must be between 1 and 65535.';
    return null;
  }, name: 'gallery.field.portError');

  late final Computed<String?> _dnsError = computed(() {
    final text = _dns.value.trim();
    final ok = RegExp(r'^(\d{1,3})(\.\d{1,3}){3}$').hasMatch(text) && text.split('.').every((p) => int.parse(p) <= 255);
    return ok ? null : 'Enter an IPv4 address such as 1.1.1.1.';
  }, name: 'gallery.field.dnsError');

  late final Computed<String?> _urlError = computed(() {
    final text = _url.value.trim();
    if (text.isEmpty) return null;
    final uri = Uri.tryParse(text);
    return uri != null && (uri.scheme == 'https' || uri.scheme == 'http') && uri.host.isNotEmpty
        ? null
        : 'Enter a full http or https address.';
  }, name: 'gallery.field.urlError');

  @override
  Widget build(BuildContext context) {
    return GalleryPage(
      intro: 'Text inputs in every state, an app\'s History search box, and the Settings form with live validation.',
      children: [
        Section('Input states', [
          const Case('Rest', GlazeInput(semanticLabel: 'Rest'), half: true),
          const Case('Hover me', GlazeInput(semanticLabel: 'Hover'), half: true),
          Case('Focused', GlazeInput(autofocus: true, semanticLabel: 'Focused'), half: true),
          Case(
            'With a value',
            GlazeInput(value: _value, onValueChange: (v, _) => _value.value = v, semanticLabel: 'Value'),
            half: true,
          ),
          const Case('Placeholder', GlazeInput(placeholder: 'Subscription URL', semanticLabel: 'URL'), half: true),
          const Case('Placeholder, CJK', GlazeInput(placeholder: '搜索节点，例如 东京', semanticLabel: 'Search'), half: true),
          Case(
            'Disabled',
            GlazeInput(
              value: _fixedDns,
              onValueChange: (v, _) => _fixedDns.value = v,
              disabled: _off,
              semanticLabel: 'Disabled',
            ),
            half: true,
          ),
          Case(
            'Read-only',
            GlazeInput(
              value: _readOnly,
              onValueChange: (v, _) => _readOnly.value = v,
              readOnly: _on,
              semanticLabel: 'Read-only',
            ),
            half: true,
          ),
          Case(
            'Invalid',
            GlazeInput(value: _bad, onValueChange: (v, _) => _bad.value = v, invalid: _on, semanticLabel: 'Invalid'),
            half: true,
          ),
          Case(
            'Password',
            GlazeInput(
              value: _password,
              onValueChange: (v, _) => _password.value = v,
              obscure: true,
              maxLength: 24,
              semanticLabel: 'Password',
            ),
            half: true,
          ),
        ]),
        Section('In context', [
          Case(
            'History search',
            GlazeInput(
              value: _search,
              onValueChange: (v, _) => _search.value = v,
              placeholder: 'Search history',
              leadingIcon: iconSearch,
              clearable: true,
              clearLabel: 'Clear search',
              semanticLabel: 'Search history',
            ),
            description: 'Leading icon; a clear button once there is text.',
          ),
          Case(
            'Settings form',
            GlazeFieldGroup(
              children: [
                GlazeField.input(
                  label: 'Proxy port',
                  required: true,
                  description: 'The port the local proxy listens on.',
                  error: _portError,
                  value: _port,
                  onValueChange: (v, _) => _port.value = v,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9a-z]'))],
                  maxLength: 8,
                ),
                GlazeField.input(
                  label: 'DNS server',
                  description: 'Used when a rule does not name one.',
                  error: _dnsError,
                  value: _dns,
                  onValueChange: (v, _) => _dns.value = v,
                  reserveErrorLines: 1,
                ),
                GlazeField.input(
                  label: 'Subscription URL',
                  description: 'Refreshed every day.',
                  error: _urlError,
                  value: _url,
                  onValueChange: (v, _) => _url.value = v,
                  placeholder: 'https://example.com/sub',
                  clearable: true,
                ),
                GlazeField.input(label: '备注', description: '只显示在本机。', placeholder: '例如 公司网络'),
                GlazeField.input(
                  label: 'Locked by policy',
                  description: 'Managed by your organization.',
                  disabled: _off,
                  value: _locked,
                  onValueChange: (v, _) => _locked.value = v,
                ),
              ],
            ),
            description: 'Label, description, live error.',
          ),
        ]),
      ],
    );
  }
}
