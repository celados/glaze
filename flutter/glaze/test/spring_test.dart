import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

void main() {
  test('each tier settles when the web CSS spring does', () {
    for (final tier in [GlazeMotionTokens.fast, GlazeMotionTokens.moderate, GlazeMotionTokens.slow]) {
      final s = GlazeSpring.tier(tier);
      // motion is done at `duration`; the CSS curve rounds that up to 50ms.
      expect(s.settle.inMicroseconds, (tier.duration * 1e6).round());
      expect(((s.settle.inMilliseconds + 49) ~/ 50) * 50, tier.settle.inMilliseconds);
    }
  });

  test('the slow spring overshoots like its linear() curve', () {
    final s = GlazeSpring.tier(GlazeMotionTokens.slow);
    // tokens.stylex.ts slowSpringEasing peaks at 1.003.
    var peak = 0.0;
    for (var ms = 0; ms <= 250; ms++) {
      final v = s.at(ms / 1000);
      if (v > peak) peak = v;
    }
    expect(peak, closeTo(1.003, 0.001));
  });

  test('the moderate curve matches the web samples', () {
    final s = GlazeSpring.tier(GlazeMotionTokens.moderate);
    // moderateSpringEasing: 20 samples over 200ms, every 10ms.
    const web = [0, 0.1244, 0.3428, 0.5438, 0.698, 0.8064, 0.8786, 0.9252, 0.9546, 0.9727];
    for (var i = 0; i < web.length; i++) {
      expect(s.at(i * 0.0105), closeTo(web[i], 0.02), reason: 'sample $i');
    }
  });

  test('oklab mix matches CSS color-mix', () {
    // color-mix(in oklab, #171717 90%, #FAFAFA) = #292929 (the ink brand primaryHover)
    final c = GlazeColor.mixOklab(const Color(0xFF171717), const Color(0xFFFAFAFA), 0.9);
    expect((c.r * 255).round(), 0x29);
  });
}
