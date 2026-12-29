import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// Loads the fonts the goldens draw with: Inter (the variable file the gallery
/// bundles, under each weight the text theme asks for) and, on macOS, the
/// system's PingFang for Chinese text and Menlo for the mono role.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  TestWidgetsFlutterBinding.ensureInitialized();
  final inter = File('example/fonts/InterVariable.ttf').readAsBytesSync();
  final loader = FontLoader('Inter');
  for (var i = 0; i < 3; i++) {
    loader.addFont(Future.value(ByteData.sublistView(inter)));
  }
  await loader.load();
  if (Platform.isMacOS) {
    File? pingfang;
    final root = Directory('/System/Library/AssetsV2');
    for (final d in root.existsSync() ? root.listSync() : const <FileSystemEntity>[]) {
      if (d is! Directory || !d.path.contains('Font')) continue;
      try {
        pingfang = d
            .listSync(recursive: true, followLinks: false)
            .whereType<File>()
            .where((f) => f.path.endsWith('PingFang.ttc'))
            .firstOrNull;
      } on FileSystemException {
        continue;
      }
      if (pingfang != null) break;
    }
    if (pingfang != null) {
      await (FontLoader('PingFang SC')..addFont(Future.value(ByteData.sublistView(pingfang.readAsBytesSync())))).load();
    }
    // The mono role's first family: the test engine has no SF Mono by that
    // name, so code draws in Menlo rather than the Ahem fallback.
    final menlo = File('/System/Library/Fonts/Menlo.ttc');
    if (menlo.existsSync()) {
      await (FontLoader('SF Mono')..addFont(Future.value(ByteData.sublistView(menlo.readAsBytesSync())))).load();
    }
  }
  await testMain();
}
