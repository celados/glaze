import 'package:flutter/widgets.dart';

import '../tokens/tokens.g.dart';
import '../foundation/smooth_scroll.dart';
import 'text.dart';

/// Every token group resolved for one theme combination: what the web gets
/// from the StyleX variables of a region (`themes.light`, a gray, a brand, a
/// shape and a size theme).
@immutable
final class GlazeThemeData {
  /// Resolves the tokens for one combination. The Flutter port's stock brand
  /// is `orange` (the web's `standard` brand is FF's ink).
  factory GlazeThemeData({
    GlazeMode mode = GlazeMode.light,
    GlazeGray gray = GlazeGray.neutral,
    GlazeBrandName brand = GlazeBrandName.orange,
    GlazeShapeName shape = GlazeShapeName.rounded,
    GlazeSizeName size = GlazeSizeName.standard,
    List<String> fontFamily = GlazeTextTheme.defaultFamily,
    List<String> fontFamilyFallback = GlazeTextTheme.cjkFallback,
    List<String> monoFamily = GlazeTextTheme.defaultMonoFamily,
  }) {
    final colors = GlazeColors.resolve(mode: mode, gray: gray);
    final surfaces = GlazeSurfaces.resolve(mode: mode, gray: gray);
    final refs = GlazeTokenRefs(colors: colors, surfaces: surfaces);
    final layers = GlazeLayers.resolve(refs: refs);
    final sizeTokens = GlazeSize.resolve(size: size);
    return GlazeThemeData._(
      mode: mode,
      gray: gray,
      brandName: brand,
      shapeName: shape,
      sizeName: size,
      colors: colors,
      surfaces: surfaces,
      layers: layers,
      shadows: GlazeShadowColors.resolve(mode: mode),
      charts: GlazeChartColors.resolve(mode: mode, colors: colors, layers: layers),
      brand: GlazeBrandColors.resolve(mode: mode, brand: brand, refs: refs),
      danger: GlazeStatusColors.danger(mode: mode),
      success: GlazeStatusColors.success(mode: mode),
      warning: GlazeStatusColors.warning(mode: mode),
      info: GlazeStatusColors.info(mode: mode),
      shape: GlazeShape.resolve(shape: shape),
      size: sizeTokens,
      pen: GlazePenColors.resolve(mode: mode, gray: gray),
      penBrand: GlazePenBrand.resolve(mode: mode, brand: brand, refs: refs),
      text: GlazeTextTheme(
        size: sizeTokens,
        colors: colors,
        fontFamily: fontFamily,
        fontFamilyFallback: fontFamilyFallback,
        monoFamily: monoFamily,
      ),
    );
  }

  /// The light theme.
  factory GlazeThemeData.light({
    GlazeBrandName brand = GlazeBrandName.orange,
    GlazeGray gray = GlazeGray.neutral,
    GlazeSizeName size = GlazeSizeName.standard,
    GlazeShapeName shape = GlazeShapeName.rounded,
  }) => GlazeThemeData(brand: brand, gray: gray, size: size, shape: shape);

  /// The dark theme.
  factory GlazeThemeData.dark({
    GlazeBrandName brand = GlazeBrandName.orange,
    GlazeGray gray = GlazeGray.neutral,
    GlazeSizeName size = GlazeSizeName.standard,
    GlazeShapeName shape = GlazeShapeName.rounded,
  }) => GlazeThemeData(mode: GlazeMode.dark, brand: brand, gray: gray, size: size, shape: shape);

  const GlazeThemeData._({
    required this.mode,
    required this.gray,
    required this.brandName,
    required this.shapeName,
    required this.sizeName,
    required this.colors,
    required this.surfaces,
    required this.layers,
    required this.shadows,
    required this.charts,
    required this.brand,
    required this.danger,
    required this.success,
    required this.warning,
    required this.info,
    required this.shape,
    required this.size,
    required this.pen,
    required this.penBrand,
    required this.text,
  });

  final GlazeMode mode;
  final GlazeGray gray;
  final GlazeBrandName brandName;
  final GlazeShapeName shapeName;
  final GlazeSizeName sizeName;

  final GlazeColors colors;
  final GlazeSurfaces surfaces;
  final GlazeLayers layers;
  final GlazeShadowColors shadows;
  final GlazeChartColors charts;
  final GlazeBrandColors brand;
  final GlazeStatusColors danger;
  final GlazeStatusColors success;
  final GlazeStatusColors warning;
  final GlazeStatusColors info;
  final GlazeShape shape;
  final GlazeSize size;
  final GlazePenColors pen;
  final GlazePenBrand penBrand;
  final GlazeTextTheme text;

  GlazeSpacing get spacing => GlazeSpacing.values;
  GlazeTypography get typography => GlazeTypography.values;

  bool get isDark => mode == GlazeMode.dark;
  Brightness get brightness => isDark ? Brightness.dark : Brightness.light;

  /// The status role by name.
  GlazeStatusColors status(GlazeStatus status) => switch (status) {
    GlazeStatus.danger => danger,
    GlazeStatus.success => success,
    GlazeStatus.warning => warning,
    GlazeStatus.info => info,
  };

  /// The same combination with some axes changed (a region pinned to dark,
  /// a compact toolbar).
  GlazeThemeData copyWith({
    GlazeMode? mode,
    GlazeGray? gray,
    GlazeBrandName? brand,
    GlazeShapeName? shape,
    GlazeSizeName? size,
  }) => GlazeThemeData(
    mode: mode ?? this.mode,
    gray: gray ?? this.gray,
    brand: brand ?? brandName,
    shape: shape ?? shapeName,
    size: size ?? sizeName,
    fontFamily: text.fontFamily,
    fontFamilyFallback: text.fontFamilyFallback,
    monoFamily: text.monoFamily,
  );

  @override
  bool operator ==(Object other) =>
      other is GlazeThemeData &&
      other.mode == mode &&
      other.gray == gray &&
      other.brandName == brandName &&
      other.shapeName == shapeName &&
      other.sizeName == sizeName &&
      other.text.fontFamily == text.fontFamily &&
      other.text.fontFamilyFallback == text.fontFamilyFallback &&
      other.text.monoFamily == text.monoFamily;

  @override
  int get hashCode => Object.hash(mode, gray, brandName, shapeName, sizeName);
}

/// The four status roles.
enum GlazeStatus { danger, success, warning, info }

/// Provides a [GlazeThemeData] to a subtree, with the default text style
/// (body, foreground) and the icon theme of the web's root.
class GlazeTheme extends StatelessWidget {
  const GlazeTheme({
    super.key,
    required this.data,
    required this.child,
    this.scrollBehavior = const GlazeScrollBehavior(),
  });

  final GlazeThemeData data;
  final Widget child;

  /// The [ScrollConfiguration] behavior installed for the subtree, so every
  /// scrollable below has Glaze's scrolling (a gliding mouse wheel) without
  /// being wired in. Pass null to leave the ambient behavior alone.
  final ScrollBehavior? scrollBehavior;

  /// The nearest theme. Throws when there is none: every Glaze widget needs one.
  static GlazeThemeData of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<_GlazeThemeScope>();
    assert(scope != null, 'No GlazeTheme above ${context.widget.runtimeType}.');
    return scope!.data;
  }

  static GlazeThemeData? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<_GlazeThemeScope>()?.data;

  @override
  Widget build(BuildContext context) {
    Widget content = child;
    final behavior = scrollBehavior;
    if (behavior != null) content = ScrollConfiguration(behavior: behavior, child: content);
    return _GlazeThemeScope(
      data: data,
      child: DefaultTextStyle(
        style: data.text.body.copyWith(color: data.colors.foreground),
        child: IconTheme(
          data: IconThemeData(color: data.colors.foreground, size: data.size.icon),
          child: content,
        ),
      ),
    );
  }
}

class _GlazeThemeScope extends InheritedWidget {
  const _GlazeThemeScope({required this.data, required super.child});
  final GlazeThemeData data;
  @override
  bool updateShouldNotify(_GlazeThemeScope old) => old.data != data;
}

/// Sugar: `context.glaze`.
extension GlazeContext on BuildContext {
  GlazeThemeData get glaze => GlazeTheme.of(this);
}
