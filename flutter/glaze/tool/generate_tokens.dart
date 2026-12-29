// Generates lib/src/tokens/tokens.g.dart from the web Glaze's token sources:
//
// - tool/glaze.tokens.json (itself generated from the StyleX sources by
//   scripts/generate-flutter-token-source.mjs; the web lint fails when it is stale),
// - the `motion` and `font` groups of src/styles/tokens.stylex.ts (generated
//   defaults and the variable-font settings, which the JSON does not carry),
// - the shadow ladders of src/styles/elevation.stylex.ts,
// - the `--chart-*` and `--legend*` palette of src/styles/chart.stylex.ts.
//
// Run from flutter/glaze:
//   dart run tool/generate_tokens.dart          write the file
//   dart run tool/generate_tokens.dart --check  fail when it is stale (CI)
//
// The generator is generic over the JSON: each token group, split by the theme
// axes its values vary on, becomes one class. A group or axis combination it
// does not know fails the run, so a new web token is noticed, not dropped.
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

const _out = 'lib/src/tokens/tokens.g.dart';
const _json = 'tool/glaze.tokens.json';
const _stylex = '../../src/styles/tokens.stylex.ts';
const _elevation = '../../src/styles/elevation.stylex.ts';
const _chart = '../../src/styles/chart.stylex.ts';

/// Class name for each `group|axes` signature.
const _classes = <String, String>{
  'colors|mode,gray': 'GlazeColors',
  'surfaces|mode,gray': 'GlazeSurfaces',
  'layer|': 'GlazeLayers',
  'shadows|mode': 'GlazeShadowColors',
  'brand|mode,brand': 'GlazeBrandColors',
  'danger|mode': 'GlazeStatusColors',
  'success|mode': 'GlazeStatusColors',
  'warning|mode': 'GlazeStatusColors',
  'info|mode': 'GlazeStatusColors',
  'shape|shape': 'GlazeShape',
  'size|size': 'GlazeSize',
  'size|': 'GlazeSize',
  'pen|size': 'GlazePenSize',
  'pen|': 'GlazePenSize',
  'pen|mode,gray': 'GlazePenColors',
  'pen|mode,brand': 'GlazePenBrand',
  'spacing|': 'GlazeSpacing',
  'typography|': 'GlazeTypography',
};

/// Groups that are not generated from the JSON (font comes from StyleX).
const _skipped = {'font'};

const _axes = ['mode', 'gray', 'brand', 'shape', 'size'];
const _enumNames = {
  'mode': 'GlazeMode',
  'gray': 'GlazeGray',
  'brand': 'GlazeBrandName',
  'shape': 'GlazeShapeName',
  'size': 'GlazeSizeName',
};

String _ident(String raw) {
  if (raw == 'default') return 'standard';
  final parts = raw.split('-');
  return parts.first + parts.skip(1).map((p) => p[0].toUpperCase() + p.substring(1)).join();
}

String _color(String hex) {
  var h = hex.substring(1).toUpperCase();
  if (h.length == 3) h = '${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}';
  if (h.length == 6) h = '${h}FF';
  if (h.length != 8) throw FormatException('bad color $hex');
  return 'Color(0x${h.substring(6)}${h.substring(0, 6)})';
}

/// Converts CSS `oklch(L C H [/ alpha])` to an sRGB `Color(0xAARRGGBB)` literal,
/// matching CSS Color 4 and `GlazeColor.oklch`.
String _oklchColor(String raw) {
  final m = RegExp(r'^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:\s*/\s*([\d.]+%?))?\s*\)$').firstMatch(raw.trim());
  if (m == null) _fail('bad oklch literal: $raw');
  double parseUnit(String s) => s.endsWith('%') ? double.parse(s.substring(0, s.length - 1)) / 100 : double.parse(s);
  final l = parseUnit(m.group(1)!);
  final c = double.parse(m.group(2)!);
  final h = double.parse(m.group(3)!);
  final alpha = m.group(4) == null ? 1.0 : parseUnit(m.group(4)!);
  final rad = h * math.pi / 180;
  final a = c * math.cos(rad);
  final b = c * math.sin(rad);
  final l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  final m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  final s_ = l - 0.0894841775 * a - 1.2914855480 * b;
  final ll = l_ * l_ * l_, mm = m_ * m_ * m_, ss = s_ * s_ * s_;
  final rLin = 4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss;
  final gLin = -1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss;
  final bLin = -0.0041960863 * ll - 0.7034186147 * mm + 1.7076147010 * ss;
  int byte(double lin) {
    final v = lin <= 0.0031308 ? 12.92 * lin : 1.055 * math.pow(lin, 1 / 2.4).toDouble() - 0.055;
    return (v.clamp(0.0, 1.0) * 255).round();
  }

  final hex = [
    (alpha.clamp(0.0, 1.0) * 255).round(),
    byte(rLin),
    byte(gLin),
    byte(bLin),
  ].map((v) => v.toRadixString(16).padLeft(2, '0')).join().toUpperCase();
  return 'Color(0x$hex)';
}

String _chartFieldName(String cssProp) {
  if (cssProp.startsWith('--chart-')) {
    final rest = cssProp.substring('--chart-'.length);
    if (RegExp(r'^[1-9]\d*$').hasMatch(rest)) return 'series$rest';
    final scale = RegExp(r'^scale-0?([1-9]\d*)$').firstMatch(rest);
    if (scale != null) return 'scale${scale.group(1)}';
    return switch (rest) {
      'indicator-color' => 'indicator',
      'indicator-secondary-color' => 'indicatorSecondary',
      'scale-pattern-color' => 'scalePattern',
      _ => _ident(rest),
    };
  }
  if (cssProp == '--legend') return 'legend';
  if (cssProp.startsWith('--legend-')) return _ident(cssProp.substring('--'.length));
  _fail('unexpected chart token $cssProp');
}

String _num(Object v) {
  final d = (v as num).toDouble();
  return d == d.roundToDouble() ? '${d.toInt()}.0' : '$d';
}

class _Field {
  _Field(this.name, this.type);
  final String name;
  final String type; // color | number
  // axis-combination key → value
  final values = <String, Object>{};
  Object? constant;
}

class _Class {
  _Class(this.name, this.axes);
  final String name;
  final List<String> axes;
  final fields = <String, _Field>{};
}

String _comboKey(Map<String, Object?> theme, List<String> axes) => axes.map((a) => theme[a]).join('|');

Never _fail(String message) {
  stderr.writeln('generate_tokens: $message');
  exit(2);
}

String generate() {
  final json = jsonDecode(File(_json).readAsStringSync()) as Map<String, Object?>;
  final themes = (json['themes']! as Map<String, Object?>).map(
    (k, v) => MapEntry(k, (v! as List<Object?>).cast<String>()),
  );
  final variables = json['variables']! as Map<String, Object?>;

  // Pass 1: assign each variable to a class by group and axis signature.
  final classes = <String, _Class>{};
  final statusGroups = <String>{};
  for (final entry in variables.entries) {
    final dot = entry.key.indexOf('.');
    final group = entry.key.substring(0, dot);
    final field = entry.key.substring(dot + 1);
    if (_skipped.contains(group)) continue;
    final spec = entry.value! as Map<String, Object?>;
    final type = spec['type']! as String;
    if (type != 'color' && type != 'number') _fail('${entry.key}: type $type');
    final value = spec['value'];
    final axes = <String>{};
    if (value is List) {
      for (final v in value) {
        axes.addAll(((v as Map<String, Object?>)['theme']! as Map<String, Object?>).keys);
      }
    }
    final ordered = _axes.where(axes.contains).toList();
    final signature = '$group|${ordered.join(',')}';
    final className = _classes[signature] ?? _fail('unknown token group signature $signature (${entry.key})');
    if (className == 'GlazeStatusColors') statusGroups.add(group);
    // A constant in a themed group (size.switchPillExtend) joins that group's
    // class with the same value everywhere.
    final themed = classes.values.where((c) => c.name == className).firstOrNull;
    final cls = classes.putIfAbsent(className, () => _Class(className, ordered));
    if (themed == null && ordered.isEmpty && cls.axes.isEmpty) {
      // fine: unthemed class
    }
    if (ordered.isNotEmpty && cls.axes.isEmpty && cls.fields.isNotEmpty) {
      // First variable was a constant; adopt the real axes.
      cls.axes
        ..clear()
        ..addAll(ordered);
    } else if (ordered.isNotEmpty && cls.axes.isEmpty) {
      cls.axes.addAll(ordered);
    } else if (ordered.isNotEmpty && cls.axes.join(',') != ordered.join(',')) {
      _fail('${entry.key}: axes $ordered differ from $className ${cls.axes}');
    }
    final f = cls.fields.putIfAbsent(field, () => _Field(field, type));
    if (value is List) {
      for (final v in value) {
        final m = v as Map<String, Object?>;
        f.values[_comboKey(m['theme']! as Map<String, Object?>, ordered)] = m['value']!;
      }
    } else {
      f.constant = value;
    }
  }

  final b = StringBuffer()
    ..writeln('// GENERATED by tool/generate_tokens.dart from tool/glaze.tokens.json,')
    ..writeln('// src/styles/tokens.stylex.ts, src/styles/elevation.stylex.ts and')
    ..writeln('// src/styles/chart.stylex.ts. Do not edit; run `dart run tool/generate_tokens.dart`.')
    ..writeln('// ignore_for_file: public_member_api_docs, lines_longer_than_80_chars')
    ..writeln('// dart format off')
    ..writeln()
    ..writeln("import 'dart:ui';")
    ..writeln();

  // Enums.
  for (final axis in _axes) {
    final names = axis == 'mode' ? ['light', 'dark'] : themes[axis]!;
    b.writeln('/// Glaze `$axis` themes, in the web catalog\'s order.');
    b.writeln('enum ${_enumNames[axis]} {');
    for (final n in names) {
      b.writeln("  ${_ident(n)}('$n'),");
    }
    b.writeln('  ;');
    b.writeln('  const ${_enumNames[axis]}(this.id);');
    b.writeln('  /// The web theme id.');
    b.writeln('  final String id;');
    b.writeln('}');
    b.writeln();
  }

  b
    ..writeln('/// What token references (`\$colors.foreground`) resolve against.')
    ..writeln('class GlazeTokenRefs {')
    ..writeln('  const GlazeTokenRefs({required this.colors, required this.surfaces});')
    ..writeln('  final GlazeColors colors;')
    ..writeln('  final GlazeSurfaces surfaces;')
    ..writeln('}')
    ..writeln();

  String expr(_Field f, Object v) {
    if (f.type == 'number') return _num(v);
    final s = v as String;
    if (s.startsWith(r'$')) {
      final ref = s.substring(1).split('.');
      final target = switch (ref[0]) {
        'colors' => 'r.colors',
        'surfaces' => 'r.surfaces',
        _ => _fail('unsupported reference $s'),
      };
      return '$target.${ref[1]}';
    }
    return _color(s);
  }

  for (final cls in classes.values) {
    String dartType(String t) => t == 'color' ? 'Color' : 'double';
    b.writeln('/// Token group `${cls.name}`${cls.axes.isEmpty ? '' : ', themed by ${cls.axes.join(' × ')}'}.');
    b.writeln('final class ${cls.name} {');
    b.writeln('  const ${cls.name}({');
    for (final f in cls.fields.values) {
      b.writeln('    required this.${f.name},');
    }
    b.writeln('  });');
    for (final f in cls.fields.values) {
      b.writeln('  final ${dartType(f.type)} ${f.name};');
    }
    b.writeln();
    // Resolver.
    final params = cls.axes.map((a) => 'required ${_enumNames[a]} $a').toList();
    final needsRefs = cls.fields.values.any(
      (f) => [...f.values.values, f.constant].any((v) => v is String && v.startsWith(r'$')),
    );
    final allParams = [...params, if (needsRefs) 'required GlazeTokenRefs refs'];
    final groups = cls.name == 'GlazeStatusColors' ? statusGroups.toList() : [''];
    for (final group in groups) {
      final fnName = group.isEmpty ? 'resolve' : group;
      b.writeln('  /// The values for one theme combination${group.isEmpty ? '' : ' of `$group`'}.');
      if (allParams.isEmpty) {
        b.writeln('  static const values = ${cls.name}(');
        for (final f in cls.fields.values) {
          b.writeln('    ${f.name}: ${expr(f, f.constant ?? f.values.values.first)},');
        }
        b.writeln('  );');
        continue;
      }
      b.writeln('  static ${cls.name} $fnName({${allParams.join(', ')}}) {');
      if (needsRefs) b.writeln('    final r = refs;');
      // Status groups share a class but come from different JSON groups:
      // re-read their values.
      final fields = group.isEmpty
          ? cls.fields
          : {
              for (final e in variables.entries.where((e) => e.key.startsWith('$group.')))
                e.key.substring(group.length + 1): (() {
                  final f = _Field(e.key.substring(group.length + 1), 'color');
                  for (final v in ((e.value! as Map<String, Object?>)['value']! as List<Object?>)) {
                    final m = v! as Map<String, Object?>;
                    f.values[_comboKey(m['theme']! as Map<String, Object?>, cls.axes)] = m['value']!;
                  }
                  return f;
                })(),
            };
      final combos = <List<String>>[[]];
      for (final a in cls.axes) {
        final names = a == 'mode' ? ['light', 'dark'] : themes[a]!;
        final next = <List<String>>[];
        for (final c in combos) {
          for (final n in names) {
            next.add([...c, n]);
          }
        }
        combos
          ..clear()
          ..addAll(next);
      }
      b.writeln('    return switch ((${cls.axes.join(', ')}${cls.axes.length == 1 ? ',' : ''})) {');
      for (final combo in combos) {
        final key = combo.join('|');
        final pattern = [for (var i = 0; i < combo.length; i++) '${_enumNames[cls.axes[i]]}.${_ident(combo[i])}']
            .join(', ');
        b.writeln('      ($pattern${combo.length == 1 ? ',' : ''}) => ${cls.name}(');
        for (final f in fields.values) {
          final v = f.values[key] ?? f.constant ?? _fail('${cls.name}.${f.name} has no value for $key');
          b.writeln('        ${f.name}: ${expr(f, v)},');
        }
        b.writeln('      ),');
      }
      b.writeln('    };');
      b.writeln('  }');
    }
    b.writeln('}');
    b.writeln();
  }

  // The shadow ladders (elevation.stylex.ts): box-shadow lists per mode.
  final elevation = File(_elevation).readAsStringSync();
  String shadowList(String css) {
    final out = <String>[];
    // Split on commas outside parentheses.
    var depth = 0, start = 0;
    final parts = <String>[];
    for (var i = 0; i < css.length; i++) {
      final ch = css[i];
      if (ch == '(') depth++;
      if (ch == ')') depth--;
      if (ch == ',' && depth == 0) {
        parts.add(css.substring(start, i).trim());
        start = i + 1;
      }
    }
    parts.add(css.substring(start).trim());
    for (final part in parts) {
      final inset = part.startsWith('inset ');
      final rest = inset ? part.substring(6) : part;
      final colorAt = rest.indexOf(RegExp('rgba?\\('));
      final nums = rest
          .substring(0, colorAt)
          .trim()
          .split(RegExp(r'\s+'))
          .map((n) => double.parse(n.replaceAll('px', '')))
          .toList();
      while (nums.length < 4) {
        nums.add(0);
      }
      final c = RegExp(r'rgba?\(([^)]*)\)').firstMatch(rest)!.group(1)!;
      final ch = c.split(RegExp(r'[\s,/]+')).where((x) => x.isNotEmpty).map(double.parse).toList();
      final a = (ch[3] * 255).round();
      final hex = [
        a,
        ch[0].round(),
        ch[1].round(),
        ch[2].round(),
      ].map((v) => v.toRadixString(16).padLeft(2, '0')).join().toUpperCase();
      out.add(
        'GlazeBoxShadow(dx: ${_num(nums[0])}, dy: ${_num(nums[1])}, blur: ${_num(nums[2])}, spread: ${_num(nums[3])}, color: Color(0x$hex)${inset ? ', inset: true' : ''})',
      );
    }
    return '[${out.join(', ')}]';
  }

  Map<String, String> theme(String name) {
    final start = elevation.indexOf('export const $name = stylex.createTheme(shadows, {');
    if (start < 0) _fail('no `$name` in $_elevation');
    final end = elevation.indexOf('\n})', start);
    final body = elevation.substring(start, end);
    final re = RegExp(r"^\t(\w+):\s*\n?\s*'([^']*)',", multiLine: true);
    return {for (final m in re.allMatches(body)) m.group(1)!: m.group(2)!};
  }

  final light = theme('lightShadows'), dark = theme('darkShadows');
  final ladder = light.keys.where((k) => k != 'color').toList();
  b
    ..writeln('/// One CSS box-shadow.')
    ..writeln('final class GlazeBoxShadow {')
    ..writeln(
      '  const GlazeBoxShadow({required this.dx, required this.dy, required this.blur, required this.spread, required this.color, this.inset = false});',
    )
    ..writeln('  final double dx, dy, blur, spread;')
    ..writeln('  final Color color;')
    ..writeln('  final bool inset;')
    ..writeln('}')
    ..writeln()
    ..writeln('/// The surface shadow ladder (`shadows.shadow1`…`shadow8`, src/styles/elevation.stylex.ts).')
    ..writeln('final class GlazeShadows {')
    ..writeln('  const GlazeShadows({${ladder.map((k) => 'required this.$k').join(', ')}});')
    ..writeln('  final List<GlazeBoxShadow> ${ladder.join(', ')};')
    ..writeln('  static GlazeShadows resolve({required GlazeMode mode}) => switch (mode) {');
  for (final (mode, values) in [('light', light), ('dark', dark)]) {
    b.writeln('    GlazeMode.$mode => const GlazeShadows(');
    for (final k in ladder) {
      b.writeln('      $k: ${shadowList(values[k] ?? _fail('$mode shadows lack $k'))},');
    }
    b.writeln('    ),');
  }
  b
    ..writeln('  };')
    ..writeln('}')
    ..writeln();

  // Chart palette (src/styles/chart.stylex.ts): `--chart-*` and `--legend*` tokens.
  final chartSrc = File(_chart).readAsStringSync();
  final palettes = <String, Map<String, String>>{};
  for (final m in RegExp(r'const\s+(\w+)\s*=\s*\{([^}]*)\}', multiLine: true).allMatches(chartSrc)) {
    final map = <String, String>{};
    for (final entry in RegExp(r"(\w+):\s*'([^']+)'").allMatches(m.group(2)!)) {
      map[entry.group(1)!] = entry.group(2)!;
    }
    if (map.isNotEmpty) palettes[m.group(1)!] = map;
  }

  final rootStart = chartSrc.indexOf('root: {');
  if (rootStart < 0) _fail('no `root` block in $_chart');
  final rootEnd = chartSrc.indexOf('\n\t},', rootStart);
  if (rootEnd < 0) _fail('unterminated `root` block in $_chart');
  final rootBody = chartSrc.substring(rootStart + 'root: {'.length, rootEnd);
  final rawChartTokens = <String, String>{};
  final keyRe = RegExp(r"'(--(?:chart|legend)[^']*)':\s*");
  for (final m in keyRe.allMatches(rootBody)) {
    final key = m.group(1)!;
    var i = m.end;
    var depth = 0;
    var inQuote = false;
    while (i < rootBody.length) {
      final ch = rootBody[i];
      if (ch == "'") inQuote = !inQuote;
      if (!inQuote) {
        if (ch == '(') depth++;
        if (ch == ')') depth--;
        if (ch == ',' && depth == 0) break;
      }
      i++;
    }
    rawChartTokens[key] = rootBody.substring(m.end, i).trim();
  }
  if (rawChartTokens.isEmpty) _fail('no chart tokens found in $_chart');

  late final String Function(String raw, String mode) resolveChartExpr;
  String resolveChartAtom(String raw, String mode) {
    final s = raw.trim();
    if (s.startsWith("'") && s.endsWith("'")) {
      final lit = s.substring(1, s.length - 1);
      if (lit.startsWith('oklch(')) return _oklchColor(lit);
      if (lit.startsWith('#')) return _color(lit);
      final vRef = RegExp(r'^var\((--[^)]+)\)$').firstMatch(lit);
      if (vRef != null) {
        final target = rawChartTokens[vRef.group(1)!] ?? _fail('unknown chart var ${vRef.group(1)}');
        return resolveChartExpr(target, mode);
      }
      _fail('unsupported chart string literal: $lit');
    }
    final dot = s.indexOf('.');
    if (dot > 0) {
      final head = s.substring(0, dot);
      final tail = s.substring(dot + 1);
      final pal = palettes[head];
      if (pal != null) {
        final v = pal[tail] ?? _fail('unknown palette entry $s');
        return v.startsWith('oklch(') ? _oklchColor(v) : _color(v);
      }
      if (head == 'colors') return 'colors.$tail';
      if (head == 'layer') return 'layers.$tail';
    }
    _fail('unsupported chart expression: $s');
  }

  resolveChartExpr = (String raw, String mode) {
    final s = raw.trim();
    if (s.startsWith('ld(') && s.endsWith(')')) {
      final inner = s.substring(3, s.length - 1);
      var depth = 0;
      var inQuote = false;
      var splitAt = -1;
      for (var i = 0; i < inner.length; i++) {
        final ch = inner[i];
        if (ch == "'") inQuote = !inQuote;
        if (!inQuote) {
          if (ch == '(') depth++;
          if (ch == ')') depth--;
          if (ch == ',' && depth == 0) {
            splitAt = i;
            break;
          }
        }
      }
      if (splitAt < 0) _fail('bad ld() call: $s');
      final lightExpr = inner.substring(0, splitAt).trim();
      var darkExpr = inner.substring(splitAt + 1).trim();
      if (darkExpr.endsWith(',')) darkExpr = darkExpr.substring(0, darkExpr.length - 1).trim();
      return resolveChartAtom(mode == 'light' ? lightExpr : darkExpr, mode);
    }
    return resolveChartAtom(s, mode);
  };

  final chartFields = [for (final k in rawChartTokens.keys) (css: k, dart: _chartFieldName(k))];
  b
    ..writeln('/// Chart color tokens (`--chart-*` and `--legend*`, src/styles/chart.stylex.ts).')
    ..writeln('final class GlazeChartColors {')
    ..writeln('  const GlazeChartColors({');
  for (final f in chartFields) {
    b.writeln('    required this.${f.dart},');
  }
  b.writeln('  });');
  for (final f in chartFields) {
    b.writeln('  final Color ${f.dart};');
  }
  b
    ..writeln()
    ..writeln('  /// The five default series colors (`--chart-1`…`--chart-5`).')
    ..writeln('  List<Color> get series => [series1, series2, series3, series4, series5];')
    ..writeln()
    ..writeln('  /// The five sequential scale steps (`--chart-scale-01`…`--chart-scale-05`).')
    ..writeln('  List<Color> get scale => [scale1, scale2, scale3, scale4, scale5];')
    ..writeln()
    ..writeln('  /// The values for one mode, resolving theme references against [colors] and [layers].')
    ..writeln(
      '  static GlazeChartColors resolve({required GlazeMode mode, required GlazeColors colors, required GlazeLayers layers}) => switch (mode) {',
    );
  for (final mode in ['light', 'dark']) {
    b.writeln('    GlazeMode.$mode => GlazeChartColors(');
    for (final f in chartFields) {
      b.writeln('      ${f.dart}: ${resolveChartExpr(rawChartTokens[f.css]!, mode)},');
    }
    b.writeln('    ),');
  }
  b
    ..writeln('  };')
    ..writeln('}')
    ..writeln();

  // Motion and font from the StyleX source.
  final stylex = File(_stylex).readAsStringSync();
  Map<String, String> group(String name) {
    final start = stylex.indexOf('export const $name = stylex.defineVars({');
    if (start < 0) _fail('no `$name` group in $_stylex');
    final end = stylex.indexOf('\n})', start);
    final body = stylex.substring(start, end);
    final out = <String, String>{};
    final re = RegExp(r'''^\t(\w+):\s*\n?\s*(['"])(.*?)\2,''', multiLine: true);
    for (final m in re.allMatches(body)) {
      out[m.group(1)!] = m.group(3)!;
    }
    return out;
  }

  final motion = group('motion');
  double seconds(String s) => double.parse(s);
  int ms(String s) => int.parse(s.replaceAll('ms', ''));
  b
    ..writeln('/// One Fluid motion tier: the enter spring (motion.dev duration-based')
    ..writeln('/// spring, seconds and bounce) and the exit tween (ease-out, seconds).')
    ..writeln('final class GlazeMotionTier {')
    ..writeln(
      '  const GlazeMotionTier({required this.duration, required this.bounce, required this.exit, required this.settle});',
    )
    ..writeln('  /// The enter spring\'s duration, seconds (motion\'s `duration`).')
    ..writeln('  final double duration;')
    ..writeln('  /// 0 is critically damped.')
    ..writeln('  final double bounce;')
    ..writeln('  /// The exit tween\'s duration, seconds.')
    ..writeln('  final double exit;')
    ..writeln('  /// The spring\'s settle time as the web\'s CSS spring runs it.')
    ..writeln('  final Duration settle;')
    ..writeln('}')
    ..writeln()
    ..writeln('/// The `motion` token group\'s defaults (src/styles/tokens.stylex.ts).')
    ..writeln('abstract final class GlazeMotionTokens {');
  for (final tier in ['fast', 'moderate', 'slow']) {
    final parts = motion[tier]!.split(' ');
    b.writeln(
      '  static const $tier = GlazeMotionTier(duration: ${seconds(parts[0])}, bounce: ${_num(double.parse(parts[1]))}, '
      'exit: ${seconds(motion['${tier}Exit']!)}, settle: Duration(milliseconds: ${ms(motion['${tier}SpringDuration']!)}));',
    );
  }
  b
    ..writeln('  /// Hover and press color fades (FF `duration-80`).')
    ..writeln('  static const colorFade = Duration(milliseconds: ${ms(motion['colorFade']!)});')
    ..writeln('  /// An indeterminate indicator\'s cycle.')
    ..writeln('  static const loop = Duration(milliseconds: ${ms(motion['loopDuration']!)});')
    ..writeln('  /// The loading glyph\'s dash breathing.')
    ..writeln('  static const loopBreath = Duration(milliseconds: ${ms(motion['loopBreathDuration']!)});')
    ..writeln('}')
    ..writeln();

  final font = group('font');
  String variations(String css) {
    final re = RegExp(r"'(\w{4})'\s+([\d.]+)");
    return re
        .allMatches(css)
        .map((m) => "FontVariation('${m.group(1)}', ${_num(double.parse(m.group(2)!))})")
        .join(', ');
  }

  final families = RegExp(r"'([^']+)'").allMatches(font['sans']!).map((m) => m.group(1)!).toList();
  b
    ..writeln('/// The `font` group: family and the variable-font weight settings.')
    ..writeln('abstract final class GlazeFontTokens {')
    ..writeln("  /// The sans families in order (web: ${font['sans']}).")
    ..writeln('  static const sans = <String>[${families.map((f) => "'$f'").join(', ')}];')
    ..writeln('  static const normal = <FontVariation>[${variations(font['normal']!)}];')
    ..writeln('  static const semibold = <FontVariation>[${variations(font['semibold']!)}];')
    ..writeln('  static const bold = <FontVariation>[${variations(font['bold']!)}];')
    ..writeln('}');
  return b.toString();
}

void main(List<String> args) {
  final check = args.contains('--check');
  final next = generate();
  final file = File(_out);
  if (check) {
    if (!file.existsSync() || file.readAsStringSync() != next) {
      stderr.writeln(
        '$_out is stale: the web tokens changed. Run `dart run tool/generate_tokens.dart` in flutter/glaze and commit.',
      );
      exit(1);
    }
    stdout.writeln('tokens up to date');
    return;
  }
  file.parent.createSync(recursive: true);
  file.writeAsStringSync(next);
  stdout.writeln('wrote $_out');
}
