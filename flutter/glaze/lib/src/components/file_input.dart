import 'dart:async' show unawaited;
import 'dart:ui' show FontFeature, SemanticsRole, SemanticsValidationResult;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/agent.dart';
import '../behavior/change.dart';
import '../behavior/file_input.dart';
import '../foundation/interaction.dart';
import '../foundation/paint.dart';
import '../foundation/readable.dart';
import '../foundation/roving.dart';
import '../foundation/surface.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../raw/agent.dart';
import '../theme/color.dart';
import '../theme/text.dart';
import '../theme/theme.dart';
import 'button.dart';

/// A byte count for people, as UI SDK's `formatFileSize` (decimal units):
/// "70 bytes", "1.2 kB", "12 kB", "3.4 MB".
String formatGlazeFileSize(int bytes) {
  const units = ['bytes', 'kB', 'MB', 'GB', 'TB'];
  var value = bytes.toDouble();
  var unit = 0;
  while (value.roundToDouble() >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit++;
  }
  if (unit == 0) return bytes == 1 ? '1 byte' : '$bytes bytes';
  var s = value.toStringAsFixed(value < 10 ? 1 : 0);
  if (s.contains('.')) s = s.replaceFirst(RegExp(r'\.?0+$'), '');
  return '$s ${units[unit]}';
}

/// The glyph for a file's type (web `glyphFor`): images, text and PDFs, else a
/// plain page. A file without a MIME type is judged by its extension.
GlazeIconData _glyphFor(GlazeFile f) {
  final type = f.mimeType ?? '';
  const images = {'.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.heic', '.avif'};
  const texts = {'.txt', '.md', '.csv', '.log', '.pdf'};
  if (type.startsWith('image/') || (type.isEmpty && images.contains(f.extension))) return iconFileImage;
  if (type.startsWith('text/') || type == 'application/pdf' || (type.isEmpty && texts.contains(f.extension))) {
    return iconFileText;
  }
  return iconFile;
}

/// A drop zone with a browse button, and a row per chosen file under it (web
/// `FileInput`, `src/components/file-input.tsx`, `src/styles/file-input.stylex.ts`;
/// behavior from UI SDK `FileInput`, `components/file-input.md`).
///
/// **The platform boundary.** Glaze has no platform plugins, so the app brings
/// the two things that need one:
///
///  - *Picking.* [onPick] opens the app's file chooser and completes with the
///    chosen files, or null when the user cancels. A press on the zone or on
///    the Browse button (click, Enter, Space) calls it; one pick runs at a time.
///  - *OS drops.* The app's drop plugin reports hover through [dragging] (the
///    drag-over look) and hands dropped files to `GlazeFileInput.add`, with the
///    same rules the widget has (`GlazeFileRules`) and the same [value] readable.
///
/// **Rules.** [accept], [multiple], [maxSize], [minSize] and [maxFiles] check
/// every arrival, from the picker or a drop. A rejected file never joins; the
/// widget reports them through [onRejected] and the app says why (a
/// `GlazeField` error under the zone). Without [multiple] a new file replaces
/// the current one, and a rejected one leaves it.
///
/// **State** (UI SDK `value` / `defaultValue` / `onValueChange`). [value] is
/// the controlled list: the control reads it and never writes it, so the app
/// writes its own source in [onValueChange] (`value: s, onValueChange: (v, _)
/// => s.value = v`, or a store action). [defaultValue] starts an uncontrolled
/// control, which owns the list and writes it itself. Replace the list to
/// change it, never mutate it. [onValueChange] runs for changes the user makes,
/// before the write; it may cancel or override.
///
/// **Rows.** Glyph, name (ellipsized at the end), size and a remove button.
/// The list has one Tab stop; Up, Down, Home and End move between rows and
/// Delete or Backspace removes the focused one. Focus then goes to the
/// neighbor row, or the Browse button when the list is empty. Remove buttons
/// are named "Remove name" and stay out of the Tab order.
///
/// **Semantics.** The Browse button carries the accessible name
/// ([semanticLabel], else [triggerLabel]) and the zone's hint, invalid state
/// and description; the list is a labelled list with an item per file named
/// "name, size".
class GlazeFileInput extends StatefulWidget {
  const GlazeFileInput({
    super.key,
    this.value,
    this.defaultValue = const [],
    this.onPick,
    this.dragging,
    this.multiple = false,
    this.accept,
    this.maxSize,
    this.minSize,
    this.maxFiles,
    this.disabled,
    this.invalid,
    this.label = 'Drag and drop files here',
    this.description,
    this.triggerLabel = 'Browse files',
    this.listLabel = 'Files',
    this.onValueChange,
    this.onRejected,
    this.focusNode,
    this.autofocus = false,
    this.semanticLabel,
    this.semanticHint,
    this.isRequired = false,
    this.width,
  }) : assert(maxFiles == null || maxFiles >= 0, 'maxFiles cannot be negative');

  /// The chosen files, controlled: read, never written (the app writes its
  /// own source in [onValueChange]). Null: the control owns its list.
  final Readable<List<GlazeFile>>? value;

  /// The files at first, when uncontrolled (`value` omitted).
  final List<GlazeFile> defaultValue;

  /// Opens the app's chooser; completes with the files, or null on cancel.
  /// Null: the zone and button do nothing (drops only).
  final Future<List<GlazeFile>?> Function()? onPick;

  /// A drag is over the zone (the app's drop plugin drives it): the zone's
  /// edge turns the focus blue and its glyph to ink.
  final Readable<bool>? dragging;

  /// Several files; otherwise a new file replaces the current one.
  final bool multiple;

  /// Extensions and MIME patterns, such as `['.json', '.yaml', 'image/*']`.
  final List<String>? accept;

  /// Largest file in bytes.
  final int? maxSize;

  /// Smallest file in bytes.
  final int? minSize;

  /// The most files in the list.
  final int? maxFiles;

  /// No focus, no pointer, no drop effect, half strength.
  final Readable<bool>? disabled;

  /// The danger edge and `invalid` semantics.
  final Readable<bool>? invalid;

  /// The zone's heading (the web's "Drag and drop files here").
  final String label;

  /// A muted line under the heading (the accepted types, a size limit).
  final String? description;

  /// The browse button's text.
  final String triggerLabel;

  /// The list's accessible name.
  final String listLabel;

  /// The user (or an agent) picked, dropped or removed files; the new list,
  /// asked before the write, after the rules: `details.cancel()` keeps the
  /// list, `details.override(list)` writes another. Not called for a write to
  /// the app's own source, and never for files the rules refused.
  final GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onValueChange;

  /// Files the rules refused, from a pick; empty batches are not reported.
  final ValueChanged<List<GlazeFileRejection>>? onRejected;

  /// The browse button's node: a field's label press focuses it.
  final FocusNode? focusNode;
  final bool autofocus;

  /// The browse button's accessible name; defaults to [triggerLabel].
  final String? semanticLabel;

  /// The accessible description (a field's description and error).
  final Readable<String?>? semanticHint;

  /// Announced as required (the control does not validate).
  final bool isRequired;

  /// The control's width; null fills the available width.
  final double? width;

  /// Adds [incoming] (a drop) to [value] under [rules], as a pick would
  /// (through the change funnel, reason `drop`), and reports the refused ones
  /// to [onRejected]. Returns the rules' result. Call it from the drop
  /// plugin's callback; check the field is not disabled there.
  static GlazeFileAdd add(
    Readable<List<GlazeFile>> value,
    List<GlazeFile> incoming, {
    GlazeFileRules rules = const GlazeFileRules(),
    ValueChanged<List<GlazeFileRejection>>? onRejected,
    GlazeChangeCallback<List<GlazeFile>, FileInputChangeReason>? onValueChange,
  }) => FileInputController(
    inputs: Readable.constant(
      FileInputInputs(value: value, rules: rules, onValueChange: onValueChange, onRejected: onRejected),
      name: 'fileInput.drop',
    ),
  ).requestAdd(incoming, reason: FileInputChangeReason.drop);

  @override
  State<GlazeFileInput> createState() => _GlazeFileInputState();
}

class _GlazeFileInputState extends State<GlazeFileInput> with TickerProviderStateMixin, ReactiveState<GlazeFileInput> {
  late final WidgetInput<FileInputInputs> _inputs = input(_inputsOf(widget), name: 'fileInput.inputs');
  late final FileInputController _c = FileInputController(inputs: _inputs.readable, initial: widget.defaultValue);
  final _agent = RawAgentSlot();

  FileInputInputs _inputsOf(GlazeFileInput w) => FileInputInputs(
    value: w.value,
    onValueChange: w.onValueChange,
    rules: GlazeFileRules(
      accept: w.accept,
      multiple: w.multiple,
      maxSize: w.maxSize,
      minSize: w.minSize,
      maxFiles: w.maxFiles,
    ),
    onRejected: w.onRejected,
    disabled: w.disabled,
  );

  Readable<bool> get _off => widget.disabled.orNo;
  Readable<bool> get _drag => widget.dragging.orNo;
  Readable<bool> get _invalid => widget.invalid.orNo;
  // The motion's watcher follows whichever readables the input was last given.
  late final WidgetInput<Readable<bool>> _offIn = input(_off, name: 'fileInput.disabled');
  late final WidgetInput<Readable<bool>> _dragIn = input(_drag, name: 'fileInput.dragging');
  late final WidgetInput<Readable<bool>> _invalidIn = input(_invalid, name: 'fileInput.invalid');

  final Signal<bool> _hovered = signal(false, name: 'fileInput.hovered');

  late final GlazeMotion<double> _hover = motionDouble(0, name: 'fileInput.hover');
  late final GlazeMotion<double> _over = motionDouble(
    _dragIn.peekNow && !_offIn.peekNow ? 1 : 0,
    name: 'fileInput.drag',
  );
  late final GlazeMotion<double> _danger = motionDouble(_invalidIn.peekNow ? 1 : 0, name: 'fileInput.danger');
  void Function()? _stop;

  FocusNode? _ownNode;
  FocusNode get _node => widget.focusNode ?? (_ownNode ??= FocusNode(debugLabel: 'GlazeFileInput'));

  // Row nodes by position; rows beyond the list's length idle.
  final List<FocusNode> _rows = [];
  final Signal<int> _active = signal(0, name: 'fileInput.activeRow');
  bool _picking = false;

  @override
  void initState() {
    super.initState();
    _agent.bind(
      () => AgentTarget.of(
        _c,
        kind: 'file-input',
        label: widget.semanticLabel,
        actions: FileInputController.agentActions,
      ),
    );
    _stop = watch(() => (hover: _hovered.value && !_offIn.now, over: _dragIn.now && !_offIn.now, bad: _invalidIn.now), (
      v,
      _,
      _,
    ) {
      _hover.animateTo(v.hover ? 1 : 0, GlazeTransition.fade);
      _over.animateTo(v.over ? 1 : 0, GlazeTransition.fade);
      _danger.animateTo(v.bad ? 1 : 0, GlazeTransition.fade);
    });
  }

  @override
  void didUpdateWidget(GlazeFileInput old) {
    super.didUpdateWidget(old);
    _inputs.sync(_inputsOf(widget));
    _offIn.sync(_off);
    _dragIn.sync(_drag);
    _invalidIn.sync(_invalid);
    if (old.focusNode != widget.focusNode && widget.focusNode != null) {
      _ownNode?.dispose();
      _ownNode = null;
    }
  }

  @override
  void dispose() {
    _agent.dispose();
    _stop?.call();
    _hover.dispose();
    _over.dispose();
    _danger.dispose();
    for (final n in _rows) {
      n.dispose();
    }
    _ownNode?.dispose();
    super.dispose();
  }

  FocusNode _rowNode(int i) {
    while (_rows.length <= i) {
      _rows.add(FocusNode(debugLabel: 'GlazeFileInput.row${_rows.length}'));
    }
    return _rows[i];
  }

  void _pick() {
    final pick = widget.onPick;
    if (pick == null || _picking || _off.peek()) return;
    _picking = true;
    unawaited(
      pick()
          .then((picked) {
            if (!mounted || picked == null || picked.isEmpty) return;
            _c.requestAdd(picked, reason: FileInputChangeReason.picker);
          })
          .whenComplete(() => _picking = false),
    );
  }

  void _remove(int index, ChangeSource source) {
    final outcome = _c.removeAt(index, source: source);
    if (outcome != ChangeOutcome.committed && outcome != ChangeOutcome.overridden) return;
    final next = _c.files.peek();
    // Focus follows the neighbor row that slides into place, else the button.
    if (next.isEmpty) {
      _node.requestFocus();
    } else {
      final to = index.clamp(0, next.length - 1);
      _active.value = to;
      _rowNode(to).requestFocus();
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final column = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      spacing: 8,
      children: [_zone(t), _list(t)],
    );
    final body = Reactive(
      builder: (context) {
        final bad = _invalid.value;
        final hint = widget.semanticHint?.value;
        return Opacity(
          opacity: _off.value ? 0.5 : 1,
          child: Semantics(
            container: true,
            hint: hint,
            isRequired: widget.isRequired ? true : null,
            validationResult: bad ? SemanticsValidationResult.invalid : SemanticsValidationResult.none,
            child: column,
          ),
        );
      },
    );
    return widget.width == null ? body : SizedBox(width: widget.width, child: body);
  }

  Widget _zone(GlazeThemeData t) {
    final trigger = Padding(
      padding: const EdgeInsets.only(top: 8),
      child: GlazeButton(
        label: widget.triggerLabel,
        variant: GlazeButtonVariant.secondary,
        disabled: _off,
        focusNode: _node,
        autofocus: widget.autofocus,
        semanticLabel: widget.semanticLabel ?? widget.triggerLabel,
        onPressed: _pick,
      ),
    );
    final content = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        spacing: 4,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: ExcludeSemantics(
              child: Reactive(
                builder: (context) => GlazeIcon(
                  iconCloudUpload,
                  size: 20,
                  color: Color.lerp(t.colors.mutedForeground, t.colors.foreground, _over.value.value),
                ),
              ),
            ),
          ),
          Text(
            widget.label,
            textAlign: TextAlign.center,
            style: t.text.control.weight(GlazeWeight.semibold).copyWith(color: t.colors.foreground),
          ),
          if (widget.description != null)
            Text(
              widget.description!,
              textAlign: TextAlign.center,
              style: t.text.caption.copyWith(color: t.colors.mutedForeground),
            ),
          trigger,
        ],
      ),
    );
    return MouseRegion(
      onEnter: (_) => _hovered.value = true,
      onExit: (_) => _hovered.value = false,
      cursor: SystemMouseCursors.basic,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: _pick,
        child: ReactivePaint(
          painter: _ZonePainter(theme: t, hover: _hover.value, over: _over.value, danger: _danger.value),
          child: SizedBox(width: double.infinity, child: content),
        ),
      ),
    );
  }

  Widget _list(GlazeThemeData t) => Reactive(
    builder: (context) {
      final list = _c.files.value;
      if (list.isEmpty) return const SizedBox(width: 0, height: 0);
      final active = _active.value.clamp(0, list.length - 1);
      return Semantics(
        container: true,
        role: SemanticsRole.list,
        label: widget.listLabel,
        child: GlazeRovingFocus(
          axis: Axis.vertical,
          loop: false,
          nodes: () => [for (var i = 0; i < _c.files.peek().length; i++) _rowNode(i)],
          onMove: (i) => _active.value = i,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            spacing: 2,
            children: [
              for (var i = 0; i < list.length; i++)
                _FileRow(
                  key: ObjectKey(list[i]),
                  theme: t,
                  file: list[i],
                  node: _rowNode(i),
                  tabStop: i == active,
                  disabled: _off,
                  onFocus: () => _active.value = i,
                  onRemove: (source) => _remove(i, source),
                ),
            ],
          ),
        ),
      );
    },
  );
}

/// The zone's box: surface 2 with the level-2 shadow, and a 1px edge that
/// fades in per state (hover: the border, a drag over: the focus ring, invalid:
/// danger).
class _ZonePainter extends ReactivePainter {
  _ZonePainter({required this.theme, required this.hover, required this.over, required this.danger});

  final GlazeThemeData theme;
  final Readable<double> hover;
  final Readable<double> over;
  final Readable<double> danger;

  @override
  void paint(Canvas canvas, Size size) {
    final box = rrectOf(Offset.zero & size, theme.shape.container);
    canvas.drawRRect(box, Paint()..color = theme.surface(2));
    paintBoxShadows(canvas, box, theme.shadow(2));
    paintOuterRing(canvas, box, GlazeColor.fade(theme.colors.border, hover.value));
    paintOuterRing(canvas, box, GlazeColor.fade(theme.danger.border, danger.value));
    paintOuterRing(canvas, box, GlazeColor.fade(theme.brand.focusRing, over.value));
  }
}

class _FileRow extends StatefulWidget {
  const _FileRow({
    super.key,
    required this.theme,
    required this.file,
    required this.node,
    required this.tabStop,
    required this.disabled,
    required this.onFocus,
    required this.onRemove,
  });

  final GlazeThemeData theme;
  final GlazeFile file;
  final FocusNode node;
  final bool tabStop;
  final Readable<bool> disabled;
  final VoidCallback onFocus;
  final ValueChanged<ChangeSource> onRemove;

  @override
  State<_FileRow> createState() => _FileRowState();
}

class _FileRowState extends State<_FileRow> {
  final Signal<bool> _hovered = signal(false, name: 'fileInput.row.hovered');
  final Signal<bool> _focused = signal(false, name: 'fileInput.row.focused');

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.delete || key == LogicalKeyboardKey.backspace) {
      if (widget.disabled.peek()) return KeyEventResult.handled;
      widget.onRemove(ChangeSource.keyboard);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.theme;
    final f = widget.file;
    final size = formatGlazeFileSize(f.size);
    final row = Padding(
      padding: const EdgeInsetsDirectional.only(start: 8, end: 4),
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: t.size.control),
        child: Row(
          spacing: 8,
          children: [
            ExcludeSemantics(
              child: GlazeIcon(_glyphFor(f), size: t.size.icon, color: t.colors.mutedForeground),
            ),
            Expanded(
              child: ExcludeSemantics(
                child: Text(
                  f.name,
                  maxLines: 1,
                  softWrap: false,
                  overflow: TextOverflow.ellipsis,
                  style: t.text.control.copyWith(color: t.colors.foreground),
                ),
              ),
            ),
            ExcludeSemantics(
              child: Text(
                size,
                maxLines: 1,
                style: t.text.caption.copyWith(
                  color: t.colors.mutedForeground,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
            // Out of the Tab order: Delete on the row is the keyboard's way.
            ExcludeFocus(
              child: GlazeButton.icon(
                icon: iconX,
                semanticLabel: 'Remove ${f.name}',
                disabled: widget.disabled,
                onPressed: () => widget.onRemove(ChangeSource.mouse),
              ),
            ),
          ],
        ),
      ),
    );
    final radius = BorderRadius.circular(t.shape.input);
    return Semantics(
      container: true,
      role: SemanticsRole.listItem,
      label: '${f.name}, $size',
      child: MouseRegion(
        onEnter: (_) => _hovered.value = true,
        onExit: (_) => _hovered.value = false,
        child: Focus(
          focusNode: widget.node,
          skipTraversal: !widget.tabStop,
          onFocusChange: (focused) {
            _focused.value = focused;
            if (focused) widget.onFocus();
          },
          onKeyEvent: _onKey,
          child: Reactive(
            builder: (context) {
              final hover = _hovered.value && !widget.disabled.value;
              final ring = _focused.value && GlazeModality.keyboard.value;
              return DecoratedBox(
                decoration: BoxDecoration(color: hover ? t.colors.hover : null, borderRadius: radius),
                position: DecorationPosition.background,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    border: ring ? Border.all(color: t.brand.focusRing, width: 2) : null,
                    borderRadius: radius,
                  ),
                  position: DecorationPosition.foreground,
                  child: row,
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
