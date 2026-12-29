import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

import 'golden.dart';

/// An image whose load the test finishes.
class _Pending extends ImageProvider<_Pending> {
  final done = Completer<ImageInfo>();

  @override
  Future<_Pending> obtainKey(ImageConfiguration configuration) => SynchronousFuture(this);

  @override
  ImageStreamCompleter loadImage(_Pending key, ImageDecoderCallback decode) =>
      OneFrameImageStreamCompleter(done.future);
}

Future<ImageInfo> _info(WidgetTester tester) async {
  final image = await tester.runAsync(() {
    final recorder = ui.PictureRecorder();
    Canvas(recorder).drawRect(const Rect.fromLTWH(0, 0, 8, 8), Paint()..color = const Color(0xFF3366CC));
    return recorder.endRecording().toImage(8, 8);
  });
  return ImageInfo(image: image!);
}

Widget _avatar({
  String name = 'Ethan Huo',
  ImageProvider? image,
  String? initials,
  GlazeAvatarSize size = GlazeAvatarSize.md,
  Duration delay = Duration.zero,
  ValueChanged<GlazeAvatarLoadingStatus>? onStatus,
}) => GlazeAvatar(
  name: name,
  image: image,
  initials: initials,
  size: size,
  fallbackDelay: delay,
  onLoadingStatusChange: onStatus,
);

void main() {
  group('fallback order', () {
    testWidgets('initials of the first two words of the name', (tester) async {
      await pumpGlaze(tester, _avatar());
      expect(find.text('EH'), findsOneWidget);
      expect(find.byType(GlazeIcon), findsNothing);
    });

    test('initialsOf', () {
      expect(GlazeAvatar.initialsOf('shadcn'), 'S');
      expect(GlazeAvatar.initialsOf('  ada  king lovelace '), 'AK');
      expect(GlazeAvatar.initialsOf(''), '');
    });

    testWidgets('explicit initials win over the name', (tester) async {
      await pumpGlaze(tester, _avatar(initials: 'QZ'));
      expect(find.text('QZ'), findsOneWidget);
      expect(find.text('EH'), findsNothing);
    });

    testWidgets('empty initials show the icon', (tester) async {
      await pumpGlaze(tester, _avatar(initials: ''));
      expect(find.byType(GlazeIcon), findsOneWidget);
    });

    testWidgets('an empty name shows the icon', (tester) async {
      await pumpGlaze(tester, _avatar(name: ''));
      expect(find.byType(GlazeIcon), findsOneWidget);
    });
  });

  testWidgets('sizes: sm 20, lg 48, md the control height', (tester) async {
    await pumpGlaze(
      tester,
      Row(
        mainAxisSize: MainAxisSize.min,
        children: [for (final s in GlazeAvatarSize.values) _avatar(size: s)],
      ),
      size: const Size(200, 80),
    );
    final control = GlazeTheme.of(tester.element(find.byType(GlazeAvatar).first)).size.control;
    final sizes = [for (final e in tester.widgetList(find.byType(GlazeAvatar))) tester.getSize(find.byWidget(e))];
    expect(sizes, [Size.square(20), Size.square(control), Size.square(48)]);
  });

  group('load states', () {
    testWidgets('the fallback shows while loading, the image replaces it, status is reported', (tester) async {
      final image = _Pending();
      final statuses = <GlazeAvatarLoadingStatus>[];
      await pumpGlaze(tester, _avatar(image: image, onStatus: statuses.add));
      expect(find.text('EH'), findsOneWidget);
      expect(find.byType(RawImage), findsNothing);

      image.done.complete(await _info(tester));
      await tester.pump();
      await tester.pump();
      expect(find.byType(RawImage), findsOneWidget);
      expect(find.text('EH'), findsNothing);
      expect(statuses, [GlazeAvatarLoadingStatus.loaded]);
    });

    testWidgets('an error keeps the fallback', (tester) async {
      final image = _Pending();
      final statuses = <GlazeAvatarLoadingStatus>[];
      await pumpGlaze(tester, _avatar(image: image, onStatus: statuses.add));
      image.done.completeError(StateError('404'));
      await tester.pump();
      await tester.pump();
      expect(find.text('EH'), findsOneWidget);
      expect(find.byType(RawImage), findsNothing);
      expect(statuses, [GlazeAvatarLoadingStatus.error]);
    });

    testWidgets('a new image goes back to the fallback until it loads; none goes idle', (tester) async {
      final first = _Pending(), second = _Pending();
      final statuses = <GlazeAvatarLoadingStatus>[];
      final shown = ValueNotifier<Widget>(_avatar(image: first, onStatus: statuses.add));
      addTearDown(shown.dispose);
      await pumpGlaze(tester, ValueListenableBuilder<Widget>(valueListenable: shown, builder: (_, w, _) => w));
      first.done.complete(await _info(tester));
      await tester.pump();
      await tester.pump();
      expect(find.byType(RawImage), findsOneWidget);

      shown.value = _avatar(image: second, onStatus: statuses.add);
      await tester.pump();
      await tester.pump();
      expect(find.byType(RawImage), findsNothing);
      expect(find.text('EH'), findsOneWidget);
      second.done.complete(await _info(tester));
      await tester.pump();
      await tester.pump();
      expect(find.byType(RawImage), findsOneWidget);

      shown.value = _avatar(onStatus: statuses.add);
      await tester.pump();
      await tester.pump();
      expect(find.text('EH'), findsOneWidget);
      expect(find.byType(RawImage), findsNothing);
      expect(statuses, [
        GlazeAvatarLoadingStatus.loaded,
        GlazeAvatarLoadingStatus.loading,
        GlazeAvatarLoadingStatus.loaded,
        GlazeAvatarLoadingStatus.idle,
      ]);
    });

    testWidgets('the fallback waits fallbackDelay', (tester) async {
      // pumpGlaze settles 500ms.
      await pumpGlaze(tester, _avatar(delay: const Duration(milliseconds: 600)));
      expect(find.text('EH'), findsNothing);
      await tester.pump(const Duration(milliseconds: 150));
      expect(find.text('EH'), findsOneWidget);
    });
  });

  testWidgets('semantics: an image named by the name, in the fallback and loaded', (tester) async {
    final handle = tester.ensureSemantics();
    final image = _Pending();
    await pumpGlaze(tester, _avatar(image: image));
    final node = tester.getSemantics(find.bySemanticsLabel('Ethan Huo'));
    expect(node.flagsCollection.isImage, isTrue);
    expect(find.bySemanticsLabel('EH'), findsNothing);
    image.done.complete(await _info(tester));
    await tester.pump();
    await tester.pump();
    expect(find.bySemanticsLabel('Ethan Huo'), findsOneWidget);
    handle.dispose();
  });

  group('goldens', () {
    for (final mode in modes) {
      testWidgets('sizes and accents (${mode.name})', (tester) async {
        await pumpGlaze(
          tester,
          Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 12,
            children: [
              for (final s in GlazeAvatarSize.values) _avatar(size: s),
              _avatar(size: GlazeAvatarSize.lg, initials: ''),
              const GlazeAvatar(name: 'Info', status: GlazeStatus.info, size: GlazeAvatarSize.lg),
              const GlazeAvatar(name: 'Danger', status: GlazeStatus.danger, size: GlazeAvatarSize.lg),
            ],
          ),
          mode: mode,
          size: const Size(360, 80),
        );
        await expectGolden(tester, 'avatar/sizes-${mode.name}');
      });
    }
  });
}
