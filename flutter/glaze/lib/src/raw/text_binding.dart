import 'package:flutter/widgets.dart';

import '../behavior/change.dart';
import '../behavior/input.dart';

/// The text controller's value for [text]: the caret at the end.
TextEditingValue rawTextValue(String text) => TextEditingValue(
  text: text,
  selection: TextSelection.collapsed(offset: text.length),
);

/// Reports an edit `EditableText` already applied to [text] through [input]'s
/// funnel (`input-change`) and puts [text] where the funnel decided: a cancel
/// brings the signal's text back, an override its text, a commit changes
/// nothing. Call it from the controller's listener; it does nothing while
/// the text equals the controller's state.
ChangeOutcome? rawTextEdited(
  TextEditingController text,
  InputController input, {
  ChangeSource source = ChangeSource.keyboard,
}) {
  final edited = text.text;
  if (edited == input.text.peek()) return null;
  final outcome = input.requestText(edited, reason: InputChangeReason.inputChange, source: source);
  final decided = input.text.peek();
  if (text.text != decided) text.value = rawTextValue(decided);
  return outcome;
}
