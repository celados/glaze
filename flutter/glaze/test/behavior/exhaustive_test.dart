// A component's change callback switches exhaustively over its controller's
// reason enum: the full switch compiles with no default (this file), and the
// analyzer rejects one with a branch removed (the fixture).
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/behavior.dart';
import 'package:rill/rill.dart';

Signal<T> signalOf<T>(T v) => signal<T>(v);

String _describe(ChangeDetails<String?, ListboxChangeReason> d) => switch (d.reason) {
  ListboxChangeReason.itemPress => 'press',
  ListboxChangeReason.listNavigation => 'keys',
  ListboxChangeReason.imperative => 'code',
};

String _open(ChangeDetails<bool, SelectOpenReason> d) => switch (d.reason) {
  SelectOpenReason.triggerPress || SelectOpenReason.itemPress || SelectOpenReason.imperative => 'chose',
  SelectOpenReason.escapeKey || SelectOpenReason.outsidePress => 'dismissed',
};

void main() {
  test('the full switch needs no default', () {
    String? seen;
    final value = ChangeFunnel<String?, ListboxChangeReason>(signalOf(null), onChange: (_, d) => seen = _describe(d));
    value.request('a', reason: ListboxChangeReason.listNavigation, source: ChangeSource.keyboard);
    expect(seen, 'keys');
    String? open;
    ChangeFunnel<bool, SelectOpenReason>(
      signalOf(false),
      onChange: (_, d) => open = _open(d),
    ).request(true, reason: SelectOpenReason.escapeKey, source: ChangeSource.keyboard);
    expect(open, 'dismissed');
  });

  test('a switch with a branch removed does not analyze', () async {
    final file = File('test/behavior/fixtures/missing_reason_probe.dart');
    file.writeAsStringSync(File('test/behavior/fixtures/missing_reason.dart.txt').readAsStringSync());
    try {
      final result = await Process.run('dart', ['analyze', '--format=machine', file.path]);
      final out = '${result.stdout}${result.stderr}';
      expect(out, contains('NON_EXHAUSTIVE_SWITCH_EXPRESSION'), reason: out);
      expect(result.exitCode, isNot(0));
    } finally {
      file.deleteSync();
    }
  }, timeout: const Timeout(Duration(minutes: 2)));
}
