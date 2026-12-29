// The behavior layer is pure Dart on rill: no Flutter, no dart:ui, no other
// Glaze layer (behavior-layer.md section 1).
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

final _import = RegExp(r'''^\s*(?:import|export)\s+['"]([^'"]+)['"]''', multiLine: true);

bool _allowed(String uri) =>
    uri.startsWith('package:rill/') ||
    const {'dart:async', 'dart:collection', 'dart:core', 'dart:math', 'dart:typed_data'}.contains(uri) ||
    (!uri.contains(':') && !uri.contains('..'));

void main() {
  test('lib/src/behavior imports only rill, dart: core libraries and itself', () {
    final files = Directory('lib/src/behavior')
        .listSync(recursive: true)
        .whereType<File>()
        .where((f) => f.path.endsWith('.dart'));
    expect(files, isNotEmpty);
    final bad = <String>[
      for (final f in [...files, File('lib/behavior.dart')])
        for (final m in _import.allMatches(f.readAsStringSync()))
          if (!_allowed(m[1]!) && !(f.path == 'lib/behavior.dart' && m[1]!.startsWith('src/behavior/')))
            '${f.path}: ${m[1]}',
    ];
    expect(bad, isEmpty);
  });

  test('the check catches a Flutter import', () {
    expect(_allowed('package:flutter/widgets.dart'), isFalse);
    expect(_allowed('dart:ui'), isFalse);
    expect(_allowed('../raw/listbox.dart'), isFalse);
    expect(_allowed('package:glaze/glaze.dart'), isFalse);
    expect(_allowed('selection.dart'), isTrue);
  });
}
