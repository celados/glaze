import 'package:rill/rill.dart';

/// A field's wiring (UI SDK Field and Fieldset): what the label, the
/// description and the error say of one control, as readables. A field has
/// no state of its own and decides nothing: [error] is the app's, set when
/// it judges the value wrong; this derives what follows from it.
final class FieldValidity {
  FieldValidity({required this.error, this.description}) {
    shown;
    invalid;
    valid;
    hint;
  }

  /// The error message while one shows; null or empty is none.
  final Readable<String?> error;

  /// Helper text, kept while an error shows.
  final String? description;

  /// Whether an error message shows (reactive).
  late final Computed<bool> shown = computed(() => error.value?.isNotEmpty ?? false, name: 'field.errorShown');

  /// Whether the control is invalid: an error shows (reactive).
  late final Computed<bool> invalid = computed(() => shown.value, name: 'field.invalid');

  /// The opposite of [invalid] (UI SDK `validity.valid`; reactive).
  late final Computed<bool> valid = computed(() => !invalid.value, name: 'field.valid');

  /// The description, then the error while one shows: the control's
  /// accessible description (reactive); null when neither.
  late final Computed<String?> hint = computed(() {
    final e = error.value;
    final parts = [if (description != null && description!.isNotEmpty) description!, if (e != null && e.isNotEmpty) e];
    return parts.isEmpty ? null : parts.join(' ');
  }, name: 'field.hint');
}
