import 'package:flutter/painting.dart';

import '../tokens/tokens.g.dart';

/// Glaze's text roles (`src/styles/text.stylex.ts`): each a size and its line
/// box from the density ladder (`size`), so a compact theme steps every role
/// down one notch.
///
/// Text metrics follow CSS: the line height is the role's (`size.<role>Line`
/// times the size) and the leading is split evenly above and below the glyphs
/// ([TextLeadingDistribution.even]), as a CSS line box does. Weights are the
/// variable-font settings of the `font` group (`wght` 400 / 550 / 700 plus
/// `opsz`) together with the nearest [FontWeight], so a static family or a CJK
/// fallback picks the matching face.
///
/// Register Inter so each weight resolves to the variable file (no synthetic
/// bold), e.g. in the app's pubspec:
///
/// ```yaml
/// fonts:
///   - family: Inter
///     fonts:
///       - asset: fonts/InterVariable.ttf
///       - {asset: fonts/InterVariable.ttf, weight: 600}
///       - {asset: fonts/InterVariable.ttf, weight: 700}
/// ```
final class GlazeTextTheme {
  GlazeTextTheme({
    required GlazeSize size,
    required GlazeColors colors,
    required this.fontFamily,
    required this.fontFamilyFallback,
    this.monoFamily = defaultMonoFamily,
  }) : _size = size, // ignore: prefer_initializing_formals
       _colors = colors; // ignore: prefer_initializing_formals

  /// The family an app registers: `Inter` (the web's `font.sans` lists
  /// fontsource's `Inter Variable` first, a name Flutter has no use for).
  static const defaultFamily = <String>['Inter'];

  /// Chinese fallbacks: PingFang SC on macOS, then Hiragino Sans GB and the
  /// Windows / Linux faces. The platform's own fallback still applies after
  /// these.
  static const cjkFallback = <String>['PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC'];

  final List<String> fontFamily;
  final List<String> fontFamilyFallback;

  /// The mono role's families, first choice first: an app that bundles its
  /// own code face names it here (`['GeistMono']`, registered in its
  /// pubspec). [monoFallback] and the CJK faces follow.
  final List<String> monoFamily;
  final GlazeSize _size;
  final GlazeColors _colors;

  TextStyle _role(double fontSize, double line) => TextStyle(
    inherit: false,
    fontFamily: fontFamily.first,
    fontFamilyFallback: [...fontFamily.skip(1), ...fontFamilyFallback],
    fontSize: fontSize,
    height: line,
    leadingDistribution: TextLeadingDistribution.even,
    fontWeight: FontWeight.w400,
    fontVariations: GlazeFontTokens.normal,
    letterSpacing: 0,
    color: _colors.foreground,
    textBaseline: TextBaseline.alphabetic,
    decoration: TextDecoration.none,
  );

  late final TextStyle display = _role(_size.display, _size.displayLine);
  late final TextStyle heading = _role(_size.heading, _size.headingLine);
  late final TextStyle title = _role(_size.title, _size.titleLine);
  late final TextStyle subtitle = _role(_size.subtitle, _size.subtitleLine);
  late final TextStyle body = _role(_size.body, _size.bodyLine);
  late final TextStyle caption = _role(_size.caption, _size.captionLine);
  late final TextStyle footnote = _role(_size.footnote, _size.footnoteLine);
  late final TextStyle micro = _role(_size.micro, _size.microLine);

  /// The control text (`size.text` on `size.bodyLine`): buttons, rows, inputs.
  late final TextStyle control = _role(_size.text, _size.bodyLine);

  /// The default [monoFamily]: the system's `SF Mono` (web: ui-monospace).
  static const defaultMonoFamily = <String>['SF Mono'];

  /// The monospace faces after [monoFamily] (web: SF Mono, Menlo, …). Glaze
  /// bundles no mono font: these are the platforms' own, so a consumer needs
  /// no asset.
  static const monoFallback = <String>['Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'Courier New', 'monospace'];

  /// The mono family. Its fallback ends with the theme's [fontFamilyFallback]
  /// (the CJK faces by default): the monospace faces have no Chinese, and
  /// without it Chinese in mono text draws as tofu.
  late final TextStyle mono = body.copyWith(
    fontFamily: monoFamily.first,
    fontFamilyFallback: [...monoFamily.skip(1), ...monoFallback, ...fontFamilyFallback],
    fontVariations: const <FontVariation>[],
  );
}

/// The three weights of the `font` group.
enum GlazeWeight {
  normal(FontWeight.w400, GlazeFontTokens.normal),
  semibold(FontWeight.w600, GlazeFontTokens.semibold),
  bold(FontWeight.w700, GlazeFontTokens.bold);

  const GlazeWeight(this.fontWeight, this.variations);
  final FontWeight fontWeight;
  final List<FontVariation> variations;
}

extension GlazeTextStyleWeight on TextStyle {
  /// This style at one of Glaze's weights.
  TextStyle weight(GlazeWeight w) => copyWith(fontWeight: w.fontWeight, fontVariations: w.variations);
}
