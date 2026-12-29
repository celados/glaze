import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:rill/rill.dart';
import 'package:rill_flutter/rill_flutter.dart';

import '../behavior/change.dart';
import '../behavior/field.dart';
import '../behavior/input.dart';
import '../foundation/readable.dart';
import '../icons/icon.dart';
import '../motion/motion.dart';
import '../theme/theme.dart';
import '../tokens/tokens.g.dart';
import 'input.dart';

/// What a [GlazeField] hands its control: the state it shows and the wiring
/// that ties the control to the field's label, description and error (UI SDK
/// does this with `for`, `aria-labelledby` and `aria-describedby`).
///
/// A control built on [GlazeInput] passes them on: [focusNode] as its
/// `focusNode` (a press on the label focuses it), [invalid] and [disabled] as
/// its own, [semanticLabel] and [semanticHint] as its accessible name and
/// description.
final class GlazeFieldControl {
  const GlazeFieldControl({
    required this.invalid,
    required this.valid,
    required this.disabled,
    required this.focusNode,
    required this.semanticLabel,
    required this.semanticHint,
    this.isRequired = false,
  });

  /// An error is showing: the control draws its danger ring.
  final Readable<bool> invalid;

  /// The opposite of [invalid] (UI SDK `validity.valid`).
  final Readable<bool> valid;

  /// The field is disabled.
  final Readable<bool> disabled;

  /// The label's press focuses this node; the control must use it.
  final FocusNode focusNode;

  /// The label's text: the control's accessible name.
  final String? semanticLabel;

  /// The description, then the error while one shows: the control's
  /// accessible description.
  final Readable<String?> semanticHint;

  /// The field is marked required (an asterisk after the label).
  final bool isRequired;
}

/// A form control with its label, description and error (web `Field`,
/// `FieldLabel`, `FieldDescription`, `FieldError`: `src/components/field.tsx`,
/// `src/styles/field-parts.stylex.ts`), vertical orientation.
///
/// A column, 4px between its parts: the [label] (control text size, muted,
/// danger while the field shows an error, an asterisk after it when
/// [required]), the control, the [description] (caption, muted, stays while an
/// error shows) and the [error] (caption, danger, led by a circle-alert glyph;
/// it opens with the `moderate` spring, reduced motion keeps the fade).
///
/// A press on the label focuses the control. The label names the control and
/// the description and error describe it, through [GlazeFieldControl]. Showing
/// an [error] marks the control invalid. [disabled] dims the whole field and
/// disables the control.
///
/// Validation is the app's: [error] is a readable, set when the app decides
/// the value is wrong (on every change, on blur, on a submit); this widget
/// only shows it. [reserveErrorLines] keeps room for that many caption lines
/// while no error shows, so one appearing moves nothing below the field (the
/// web's `reserveMessage`).
class GlazeField extends StatefulWidget {
  const GlazeField({
    super.key,
    this.label,
    this.description,
    this.error,
    this.required = false,
    this.disabled,
    this.reserveErrorLines = 0,
    required this.control,
  });

  /// A [GlazeInput] in a field: the input's own props, with the field's wiring
  /// (focus, invalid, disabled, name and description) filled in.
  factory GlazeField.input({
    Key? key,
    String? label,
    String? description,
    Readable<String?>? error,
    bool required = false,
    Readable<bool>? disabled,
    int reserveErrorLines = 0,
    Readable<String>? value,
    String defaultValue = '',
    String? placeholder,
    GlazeIconData? leadingIcon,
    bool clearable = false,
    Readable<bool>? readOnly,
    bool obscure = false,
    TextInputType? keyboardType,
    List<TextInputFormatter>? inputFormatters,
    int? maxLength,
    ValueChanged<String>? onSubmitted,
    GlazeChangeCallback<String, InputChangeReason>? onValueChange,
    bool autofocus = false,
    double? width,
  }) => GlazeField(
    key: key,
    label: label,
    description: description,
    error: error,
    required: required,
    disabled: disabled,
    reserveErrorLines: reserveErrorLines,
    control: (context, c) => GlazeInput(
      value: value,
      defaultValue: defaultValue,
      placeholder: placeholder,
      leadingIcon: leadingIcon,
      clearable: clearable,
      disabled: c.disabled,
      readOnly: readOnly,
      invalid: c.invalid,
      obscure: obscure,
      keyboardType: keyboardType,
      inputFormatters: inputFormatters,
      maxLength: maxLength,
      onSubmitted: onSubmitted,
      onValueChange: onValueChange,
      focusNode: c.focusNode,
      autofocus: autofocus,
      semanticLabel: c.semanticLabel,
      semanticHint: c.semanticHint,
      isRequired: c.isRequired,
      width: width,
    ),
  );

  /// The control's name, above it.
  final String? label;

  /// Helper text under the control.
  final String? description;

  /// The error under the control while it is non-empty; also marks the control
  /// invalid. Keep its identity.
  final Readable<String?>? error;

  /// Marks the label with an asterisk and the control required.
  final bool required;

  /// Disables the control and dims the label and description.
  final Readable<bool>? disabled;

  /// Caption lines kept free under the control while no error shows.
  final int reserveErrorLines;

  /// Builds the control; it receives the field's wiring.
  final Widget Function(BuildContext context, GlazeFieldControl control) control;

  @override
  State<GlazeField> createState() => _GlazeFieldState();
}

class _GlazeFieldState extends State<GlazeField> with TickerProviderStateMixin, ReactiveState<GlazeField> {
  final FocusNode _node = FocusNode(debugLabel: 'GlazeField');
  late final Readable<String?> _error = widget.error ?? Readable<String?>.constant(null, name: 'field.noError');
  // The field decides nothing: what the error and the description say of the
  // control is derived in the behavior layer.
  late FieldValidity _validity = FieldValidity(error: _error, description: widget.description);
  Computed<bool> get _shown => _validity.shown;
  Computed<String?> get _hint => _validity.hint;
  Computed<bool> get _invalid => _validity.invalid;
  late final GlazeMotion<double> _open = motionDouble(_shown.peek() ? 1 : 0, name: 'field.errorOpen');
  void Function()? _stop;

  Readable<bool> get _off => widget.disabled ?? glazeNo;

  @override
  void initState() {
    super.initState();
    _stop = watch(() => _shown.value, (shown, previous, _) {
      // The error opens on the spring when it appears; one already showing at
      // mount, or leaving, does not travel.
      if (!shown) {
        _open.jumpTo(0);
      } else if (previous == false) {
        _open.jumpTo(0);
        _open.animateTo(
          1,
          const GlazeTransition.spring(GlazeMotionTokens.moderate),
          reduced: glazeReducedMotion(context),
        );
      }
    });
  }

  @override
  void didUpdateWidget(GlazeField old) {
    super.didUpdateWidget(old);
    assert(old.error == widget.error, 'GlazeField.error must keep its identity.');
    if (old.description != widget.description) {
      _validity = FieldValidity(error: _error, description: widget.description);
    }
  }

  @override
  void dispose() {
    _stop?.call();
    _open.dispose();
    _node.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = GlazeTheme.of(context);
    final w = widget;
    final control = GlazeFieldControl(
      invalid: _invalid,
      valid: _validity.valid,
      disabled: _off,
      focusNode: _node,
      semanticLabel: w.label,
      semanticHint: _hint,
      isRequired: w.required,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (w.label != null) ...[_label(t), const SizedBox(height: 4)],
        w.control(context, control),
        if (w.description != null) ...[const SizedBox(height: 4), _description(t)],
        _errorRow(t),
      ],
    );
  }

  Widget _label(GlazeThemeData t) {
    final style = t.text.control;
    return Align(
      alignment: AlignmentDirectional.centerStart,
      // The label sits outside the input; its press must not blur it first.
      child: TextFieldTapRegion(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: _node.requestFocus,
          child: Reactive(
            builder: (context) => Opacity(
              opacity: _off.value ? 0.5 : 1,
              child: ExcludeSemantics(
                child: Text.rich(
                  TextSpan(
                    text: widget.label,
                    children: [
                      if (widget.required)
                        TextSpan(
                          text: ' *',
                          style: TextStyle(color: t.danger.text),
                        ),
                    ],
                  ),
                  style: style.copyWith(color: _invalid.value ? t.danger.text : t.colors.mutedForeground),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _description(GlazeThemeData t) => Reactive(
    builder: (context) => Opacity(
      opacity: _off.value ? 0.5 : 1,
      child: ExcludeSemantics(
        child: Text(widget.description!, style: t.text.caption.copyWith(color: t.colors.mutedForeground)),
      ),
    ),
  );

  Widget _errorRow(GlazeThemeData t) {
    final lineHeight = t.size.caption * t.size.captionLine;
    final reserve = widget.reserveErrorLines > 0 ? widget.reserveErrorLines * lineHeight + 4 : 0.0;
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: reserve),
      child: Reactive(
        builder: (context) {
          final message = _error.value;
          if (message == null || message.isEmpty) return const SizedBox(width: double.infinity);
          final open = _open.value.value.clamp(0.0, 1.0);
          return Semantics(
            liveRegion: true,
            container: true,
            child: ClipRect(
              child: Align(
                alignment: AlignmentDirectional.topStart,
                heightFactor: open,
                child: Opacity(
                  opacity: open,
                  child: Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: t.size.gap,
                      children: [
                        // The glyph sits 1px down so it centers on the first line.
                        Padding(
                          padding: const EdgeInsets.only(top: 1),
                          child: GlazeIcon(iconCircleAlert, size: t.size.icon - 2, color: t.danger.text),
                        ),
                        Expanded(
                          child: Text(message, style: t.text.caption.copyWith(color: t.danger.text)),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Fields stacked 12px apart (web `FieldGroup`): no role, no state; it only
/// spaces its children.
class GlazeFieldGroup extends StatelessWidget {
  const GlazeFieldGroup({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisSize: MainAxisSize.min,
    spacing: 12,
    children: children,
  );
}
