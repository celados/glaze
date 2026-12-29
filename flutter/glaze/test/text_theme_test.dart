import 'package:flutter_test/flutter_test.dart';
import 'package:glaze/glaze.dart';

void main() {
  test('mono falls back to the theme fallback after the monospace faces', () {
    final mono = GlazeThemeData().text.mono;
    expect(mono.fontFamilyFallback, [...GlazeTextTheme.monoFallback, ...GlazeTextTheme.cjkFallback]);

    final custom = GlazeThemeData(fontFamilyFallback: const ['Noto Sans SC']).text.mono;
    expect(custom.fontFamilyFallback!.last, 'Noto Sans SC');
  });

  test('mono takes the app\'s own family first, keeping the fallbacks', () {
    expect(GlazeThemeData().text.mono.fontFamily, 'SF Mono');
    final theme = GlazeThemeData(monoFamily: const ['GeistMono', 'JetBrains Mono']);
    expect(theme.text.mono.fontFamily, 'GeistMono');
    expect(theme.text.mono.fontFamilyFallback, [
      'JetBrains Mono',
      ...GlazeTextTheme.monoFallback,
      ...GlazeTextTheme.cjkFallback,
    ]);
    expect(theme.copyWith(mode: GlazeMode.dark).text.mono.fontFamily, 'GeistMono');
    expect(theme == GlazeThemeData(), isFalse);
  });
}
