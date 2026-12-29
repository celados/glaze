import * as stylex from '@stylexjs/stylex'

// Relational-selector markers for field-like controls (FF `group` /
// `group-hover:` / `group-focus-within:` on select triggers and combobox fields).
export const selectMarker = stylex.defineMarker()
export const comboboxMarker = stylex.defineMarker()
/**
 * Marks CommandMenuFilters: FF's bar makes the controls inside hug their
 * content (`[&_[role=combobox]]:w-auto min-w-0`), so a Select trigger drops the
 * field width it keeps in forms.
 */
export const commandFiltersMarker = stylex.defineMarker()
