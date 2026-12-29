import 'dart:io';

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

/// Goldens are drawn on macOS (the target platform; text rasterizes
/// differently elsewhere). Other platforms skip them.
final bool goldensSupported = Platform.isMacOS;

/// Pumps [child] on a themed surface at [size], in [mode].
Future<void> pumpGlaze(
  WidgetTester tester,
  Widget child, {
  GlazeMode mode = GlazeMode.light,
  Size size = const Size(320, 120),
  GlazeThemeData? theme,
  bool reducedMotion = false,
}) async {
  // Captures are taken at 1x of the layer: draw the scene at 2x so 1px rings
  // and text stay crisp in the image.
  tester.view
    ..devicePixelRatio = 1
    ..physicalSize = size * 2;
  addTearDown(tester.view.reset);
  final data = theme ?? GlazeThemeData(mode: mode);
  await tester.pumpWidget(
    Directionality(
      textDirection: TextDirection.ltr,
      child: MediaQuery(
        data: MediaQueryData(disableAnimations: reducedMotion),
        child: Shortcuts(
          shortcuts: WidgetsApp.defaultShortcuts,
          child: Actions(
            actions: WidgetsApp.defaultActions,
            child: FocusScope(
              autofocus: true,
              child: TapRegionSurface(
                child: FocusTraversalGroup(
                  child: GlazeTheme(
                    data: data,
                    child: Overlay(
                      initialEntries: [
                        OverlayEntry(
                          builder: (context) => Align(
                            alignment: Alignment.topLeft,
                            child: RepaintBoundary(
                              key: const ValueKey('golden'),
                              child: SizedBox.fromSize(
                                size: size * 2,
                                child: FittedBox(
                                  child: SizedBox.fromSize(
                                    size: size,
                                    child: ColoredBox(
                                      color: data.colors.background,
                                      child: Center(child: child),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  await tester.pump(const Duration(milliseconds: 500));
}

/// Pumps until watchers have applied and a motion has run: a watch applies
/// after the frame, its animation runs on the frames after.
Future<void> settle(WidgetTester tester) async {
  await tester.pump(const Duration(milliseconds: 500));
  await tester.pump(const Duration(milliseconds: 500));
}

/// Pumps `build(initial)` and returns a function that rebuilds the same tree
/// with another argument (a parent rebuild passing a different instance), then
/// pumps a frame.
Future<Future<void> Function(T)> pumpGlazeSwap<T>(
  WidgetTester tester,
  T initial,
  Widget Function(T value) build, {
  GlazeMode mode = GlazeMode.light,
  Size size = const Size(320, 120),
  bool reducedMotion = false,
}) async {
  var value = initial;
  late StateSetter rebuild;
  await pumpGlaze(
    tester,
    StatefulBuilder(
      builder: (context, set) {
        rebuild = set;
        return build(value);
      },
    ),
    mode: mode,
    size: size,
    reducedMotion: reducedMotion,
  );
  return (T next) async {
    rebuild(() => value = next);
    await settle(tester);
  };
}

/// The golden layer's pixels, to compare two states of one widget on any
/// platform (an assertion of "looks as it did" without a golden file).
Future<List<int>> pixelsOf(WidgetTester tester) async {
  final boundary = tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('golden')));
  final bytes = await tester.runAsync(() async {
    final image = await boundary.toImage();
    final data = await image.toByteData();
    image.dispose();
    return data!.buffer.asUint8List();
  });
  return bytes!;
}

/// Matches the golden at `goldens/<name>.png`.
Future<void> expectGolden(WidgetTester tester, String name) async {
  if (!goldensSupported) return;
  await expectLater(find.byKey(const ValueKey('golden')), matchesGoldenFile('goldens/$name.png'));
}

/// Light and dark.
const modes = [GlazeMode.light, GlazeMode.dark];
