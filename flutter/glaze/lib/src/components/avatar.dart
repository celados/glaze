import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../icons/icon.dart';
import '../theme/theme.dart';

/// `sm` is FF's 20px sidebar avatar, `md` the control height (`size.control`),
/// `lg` 48px (`src/styles/avatar.stylex.ts`).
enum GlazeAvatarSize {
  sm(20, 8),
  md(0, 0),
  lg(48, 18);

  const GlazeAvatarSize(this._side, this._initials);
  final double _side;
  final double _initials;
}

/// An avatar's image loading state (UI SDK `AvatarLoadingStatus`).
enum GlazeAvatarLoadingStatus {
  /// No image was given.
  idle,

  /// The image is being fetched or decoded.
  loading,

  /// The image is on screen; the fallback is gone.
  loaded,

  /// The image failed; the fallback stays.
  error,
}

/// A person or team (web `Avatar`, `src/components/avatar.tsx`, over UI SDK's
/// Avatar, docs `components/avatar.md`): the picture once it loads, else the
/// fallback.
///
/// **Fallback order**: the initials ([initials], else the first letters of the
/// first two words of [name]), then [icon] when there are none (an empty
/// [name]; [icon] defaults to a user glyph). An explicit [icon] with explicit
/// or derivable initials still shows the initials; to draw the glyph, give
/// [initials] as an empty string. The fallback shows from the first frame
/// until the image loads (UI SDK mounts it while no image is loaded), and stays
/// on error; [fallbackDelay] holds it back that long so a quick load does not
/// flash initials.
///
/// **Look** (`src/styles/avatar.stylex.ts`): a circle, `sm` 20px, `md` the
/// control height, `lg` 48px. The image covers it with a 1px inset ink edge
/// (`overlayInk` at 10%). The fallback tile is `mutedForeground` behind
/// `background` ink, or, with [status] / [accent], a 15% tint of that color
/// behind foreground ink.
///
/// **Semantics**: an image named [name] in every state; the initials are not
/// announced.
class GlazeAvatar extends StatefulWidget {
  const GlazeAvatar({
    super.key,
    required this.name,
    this.image,
    this.initials,
    this.icon,
    this.size = GlazeAvatarSize.md,
    this.status,
    this.accent,
    this.highContrast = false,
    this.fallbackDelay = Duration.zero,
    this.onLoadingStatusChange,
  });

  /// The person's or team's name: the announced label, and the source of the
  /// default initials.
  final String name;

  /// The picture. Null, loading or failed: the fallback shows.
  final ImageProvider? image;

  /// The tile's text; null derives it from [name], an empty string means none
  /// (the [icon] shows).
  final String? initials;

  /// The glyph when there are no initials. Defaults to a user glyph.
  final GlazeIconData? icon;
  final GlazeAvatarSize size;

  /// The fallback tile's status accent; null is FF's muted-ink tile.
  final GlazeStatus? status;

  /// An arbitrary accent (an imported brand's primary); wins over [status].
  final Color? accent;

  /// Radix's high contrast: the tint comes from the accent's step 12 (status
  /// accents only).
  final bool highContrast;

  /// How long the fallback waits before it shows (UI SDK `delay`), counted
  /// from the avatar's first frame; changing it later has no effect.
  final Duration fallbackDelay;

  /// The image's loading status changed (not called for the first status).
  final ValueChanged<GlazeAvatarLoadingStatus>? onLoadingStatusChange;

  /// The initials of [name]: the first letters of its first two words.
  static String initialsOf(String name) {
    final words = name.split(RegExp(r'\s+')).where((w) => w.isNotEmpty).take(2);
    return [for (final w in words) String.fromCharCode(w.runes.first).toUpperCase()].join();
  }

  @override
  State<GlazeAvatar> createState() => _GlazeAvatarState();
}

class _GlazeAvatarState extends State<GlazeAvatar> with ReactiveState<GlazeAvatar> {
  late final Signal<GlazeAvatarLoadingStatus> _status = signal(
    widget.image == null ? GlazeAvatarLoadingStatus.idle : GlazeAvatarLoadingStatus.loading,
    name: 'avatar.status',
  );
  late final Signal<bool> _delayed = signal(widget.fallbackDelay > Duration.zero, name: 'avatar.delayed');
  ImageStream? _stream;
  ImageStreamListener? _listener;
  ui.Image? _loaded;
  double _scale = 1;
  Timer? _timer;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    if (widget.image != null) _resolveAfterFrame();
    _startDelay();
  }

  @override
  void didUpdateWidget(GlazeAvatar old) {
    super.didUpdateWidget(old);
    if (old.image != widget.image) _resolveAfterFrame();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _unlisten();
    super.dispose();
  }

  void _startDelay() {
    if (widget.fallbackDelay <= Duration.zero) return;
    _timer = Timer(widget.fallbackDelay, () {
      if (mounted) _delayed.value = false;
    });
  }

  void _unlisten() {
    if (_listener != null) _stream?.removeListener(_listener!);
    _stream = null;
    _listener = null;
  }

  // Signal writes are not allowed while building or updating, and a cached
  // image reports synchronously: resolve after the frame.
  void _resolveAfterFrame() {
    final generation = ++_generation;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || generation != _generation) return;
      _resolve();
    });
  }

  void _resolve() {
    _unlisten();
    final image = widget.image;
    _loaded = null;
    if (image == null) {
      _set(GlazeAvatarLoadingStatus.idle);
      return;
    }
    _set(GlazeAvatarLoadingStatus.loading);
    final stream = image.resolve(createLocalImageConfiguration(context));
    _stream = stream;
    _listener = ImageStreamListener(
      (info, _) {
        if (!mounted || _stream != stream) return;
        _loaded = info.image;
        _scale = info.scale;
        _set(GlazeAvatarLoadingStatus.loaded);
      },
      onError: (_, _) {
        if (!mounted || _stream != stream) return;
        _loaded = null;
        _set(GlazeAvatarLoadingStatus.error);
      },
    );
    stream.addListener(_listener!);
  }

  void _set(GlazeAvatarLoadingStatus next) {
    if (_status.peek() == next) return;
    _status.value = next;
    widget.onLoadingStatusChange?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final c = t.colors;
    final w = widget;
    final side = w.size == GlazeAvatarSize.md ? t.size.control : w.size._side;
    final initialsSize = w.size == GlazeAvatarSize.md ? t.size.control / 2.5 : w.size._initials;

    Color? tone;
    if (w.accent != null) {
      tone = w.accent;
    } else if (w.status != null) {
      final s = t.status(w.status!);
      tone = w.highContrast ? s.high : s.primary;
    }
    final fill = tone == null ? c.mutedForeground : Color.lerp(c.background, tone, 0.15)!;
    final ink = tone == null ? c.background : c.foreground;
    final text = w.initials ?? GlazeAvatar.initialsOf(w.name);

    Widget fallback() => ColoredBox(
      color: fill,
      child: Center(
        child: text.isNotEmpty
            ? Text(
                text,
                maxLines: 1,
                softWrap: false,
                style: t.text.body.copyWith(color: ink, fontSize: initialsSize, height: 1),
              )
            : GlazeIcon(w.icon ?? iconUser, size: side / 2, color: ink),
      ),
    );

    return Semantics(
      container: true,
      image: true,
      label: w.name,
      child: ExcludeSemantics(
        child: SizedBox.square(
          dimension: side,
          child: ClipOval(
            child: Reactive(
              builder: (context) {
                final status = _status.value;
                final image = _loaded;
                if (status == GlazeAvatarLoadingStatus.loaded && image != null) {
                  return Stack(
                    fit: StackFit.expand,
                    children: [
                      RawImage(image: image, scale: _scale, fit: BoxFit.cover, filterQuality: FilterQuality.medium),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(color: c.overlayInk.withValues(alpha: 0.1)),
                        ),
                      ),
                    ],
                  );
                }
                return _delayed.value ? const SizedBox.expand() : fallback();
              },
            ),
          ),
        ),
      ),
    );
  }
}
