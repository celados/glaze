// Repro: a GlazeToastRegion at the app root, mounted by
// runApp's synchronous first build. `flutter run -d macos -t lib/root_toast.dart`.
import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';

import 'layout.dart';

final _toaster = GlazeToaster();

void main() => runApp(
  WidgetsApp(
    color: const Color(0xFFF76B15),
    home: GlazeTheme(
      data: GlazeThemeData(monoFamily: kGalleryMono),
      child: GlazeToastRegion(
        toaster: _toaster,
        child: Center(
          child: GlazeButton(label: 'Toast', onPressed: () => _toaster.show('Hello')),
        ),
      ),
    ),
    pageRouteBuilder: <T>(settings, builder) =>
        PageRouteBuilder<T>(settings: settings, pageBuilder: (context, _, _) => builder(context)),
  ),
);
