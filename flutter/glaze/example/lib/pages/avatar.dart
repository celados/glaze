import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/widgets.dart';
import 'package:glaze/glaze.dart';

import '../layout.dart';
import '../sample_avatar.dart';

/// The Avatar gallery page: sizes, the fallback order (image, initials, icon),
/// accents and the load states.
class AvatarPage extends StatelessWidget {
  const AvatarPage({super.key});

  @override
  Widget build(BuildContext context) {
    Widget row(List<Widget> children) => Cluster(spacing: context.glaze.spacing.space4, children: children);
    return GalleryPage(
      intro: 'A person or entity: an image, falling back to initials, then to an icon.',
      children: [
        Section('Sizes and fallbacks', [
          Case(
            'Image',
            row([for (final s in GlazeAvatarSize.values) GlazeAvatar(name: 'Ethan Huo', image: sampleAvatar, size: s)]),
            description: 'sm / md / lg.',
            half: true,
          ),
          Case(
            'Initials',
            row([for (final s in GlazeAvatarSize.values) GlazeAvatar(name: 'Ethan Huo', size: s)]),
            description: 'No image; sm / md / lg.',
            half: true,
          ),
          Case(
            'Icon',
            row([for (final s in GlazeAvatarSize.values) GlazeAvatar(name: 'Unknown', initials: '', size: s)]),
            description: 'No initials; sm / md / lg.',
            half: true,
          ),
        ]),
        Section('Accents', [
          Case(
            'Status and brand',
            row([
              const GlazeAvatar(name: 'Info', status: GlazeStatus.info, size: GlazeAvatarSize.lg),
              const GlazeAvatar(name: 'Success', status: GlazeStatus.success, size: GlazeAvatarSize.lg),
              const GlazeAvatar(name: 'Warning', status: GlazeStatus.warning, size: GlazeAvatarSize.lg),
              const GlazeAvatar(name: 'Danger', status: GlazeStatus.danger, size: GlazeAvatarSize.lg),
              GlazeAvatar(name: 'Brand', accent: context.glaze.brand.primary, size: GlazeAvatarSize.lg),
            ]),
          ),
        ]),
        Section('Load states', [
          Case(
            'Image fails to load',
            row([GlazeAvatar(name: 'Ada Lovelace', image: _broken, size: GlazeAvatarSize.lg)]),
            description: 'The initials stay.',
            half: true,
          ),
          Case(
            'Image never finishes',
            row([GlazeAvatar(name: 'Grace Hopper', image: _pending, size: GlazeAvatarSize.lg)]),
            description: 'The initials show while it loads.',
            half: true,
          ),
        ]),
      ],
    );
  }
}

final ImageProvider _broken = MemoryImage(Uint8List.fromList(const [1, 2, 3]));

/// An image that never resolves.
final ImageProvider _pending = _Pending();

class _Pending extends ImageProvider<_Pending> {
  @override
  Future<_Pending> obtainKey(ImageConfiguration configuration) => Future.value(this);

  @override
  ImageStreamCompleter loadImage(_Pending key, ImageDecoderCallback decode) =>
      OneFrameImageStreamCompleter(Completer<ImageInfo>().future);
}
