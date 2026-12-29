import 'dart:math' as math;
import 'dart:ui';

/// CSS color functions the web recipes use, evaluated in Dart.
///
/// `color-mix(in oklab, a p%, b)` and `oklch(L C H)` appear as literals in the
/// StyleX recipes (the button's pressed fill, the destructive reds); they are
/// computed here the way the CSS Color 4 spec does, so the values match.
abstract final class GlazeColor {
  /// `color-mix(in oklab, a <amount>, b)`, [amount] 0–1 of [a]. Premultiplied
  /// alpha as the spec does.
  static Color mixOklab(Color a, Color b, double amount) {
    final la = _toOklab(a), lb = _toOklab(b);
    final aa = a.a, ab = b.a;
    final alpha = aa * amount + ab * (1 - amount);
    if (alpha == 0) return const Color(0x00000000);
    double ch(int i) => (la[i] * aa * amount + lb[i] * ab * (1 - amount)) / alpha;
    return _fromOklab(ch(0), ch(1), ch(2), alpha);
  }

  /// `oklch(L C H / alpha)`, L 0–1, C, H in degrees.
  static Color oklch(double l, double c, double h, [double alpha = 1]) {
    final rad = h * math.pi / 180;
    return _fromOklab(l, c * math.cos(rad), c * math.sin(rad), alpha);
  }

  /// `color-mix(in oklab, c <amount>, transparent)`: the color at reduced
  /// alpha (mixing with transparent keeps the hue).
  static Color fade(Color c, double amount) => c.withValues(alpha: c.a * amount);

  static double _lin(double c) => c <= 0.04045 ? c / 12.92 : math.pow((c + 0.055) / 1.055, 2.4).toDouble();
  static double _gam(double c) => c <= 0.0031308 ? 12.92 * c : 1.055 * math.pow(c, 1 / 2.4).toDouble() - 0.055;

  static List<double> _toOklab(Color c) {
    final r = _lin(c.r), g = _lin(c.g), b = _lin(c.b);
    final l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    final m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    final s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    final l_ = _cbrt(l), m_ = _cbrt(m), s_ = _cbrt(s);
    return [
      0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
      1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
      0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    ];
  }

  static Color _fromOklab(double L, double A, double B, double alpha) {
    final l_ = L + 0.3963377774 * A + 0.2158037573 * B;
    final m_ = L - 0.1055613458 * A - 0.0638541728 * B;
    final s_ = L - 0.0894841775 * A - 1.2914855480 * B;
    final l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    final r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    final g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    final b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
    double out(double v) => _gam(v).clamp(0.0, 1.0);
    return Color.from(alpha: alpha.clamp(0.0, 1.0), red: out(r), green: out(g), blue: out(b));
  }

  static double _cbrt(double v) => v < 0 ? -math.pow(-v, 1 / 3).toDouble() : math.pow(v, 1 / 3).toDouble();
}
