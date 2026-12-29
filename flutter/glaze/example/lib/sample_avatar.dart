import 'dart:convert';

import 'package:flutter/widgets.dart';

/// A 64px gradient the gallery uses as an avatar's picture (no network).
final ImageProvider sampleAvatar = MemoryImage(
  base64Decode(
    'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAA6klEQVR42tXP0WaCAQCG4f22oy52mZJZUiYlZbJMM1NmypSkpCQlS6ZJyTTZpUTpaJfQwcN38B59PEHoen95cbj63xn6eNb/IBTWATc6IKIDojogpgNudcCdDojrgIQOSOqAlA641wFpHZDRAVkdkNMBeR1Q0AEPOqCoAx51QEkHPOmAsg541gEvOuBVB1R0QFUHvOmAdx1Q0wF1HfChAxo6oKkDWjqgrQM6OqCrA3o6oK8DBjpgqANGOmCsAyY6YKoDPnXATAfMdcCXDljogG8dsNQBKx2w1gEbHfCjA7Y64FcH7HTAnw04AS+hNxuHySS4AAAAAElFTkSuQmCC',
  ),
);
