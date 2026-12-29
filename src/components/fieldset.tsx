import * as Sdk from '@ui-sdk/solid/field'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { FieldsetStyleOptions } from '../stylex/fieldset'

import { withStyleX } from '../stylex/compose'
import { fieldsetStyle } from '../stylex/fieldset'

// Field Set on UI SDK (docs/ui-sdk-migration/components/fieldset.md): UI SDK's
// `FieldSet` and `FieldLegend` verbatim (`node_modules/@ui-sdk/solid/docs/
// components/field.md`, "Field Sets"). UI SDK owns the native `<fieldset>`
// and `<legend>` (named and disabled before scripts run), the legend naming a
// checkbox or radio group inside, a description right inside the set
// describing it, and disabling every control inside; Glaze draws the frameless
// set and its legend. Built from public layers only: `primitives/fieldset` and
// `stylex/fieldset`. The fields inside are Glaze's Field parts
// (`FieldDescription`, `FieldGroup`, `Field`).

type Styled = {
	/** StyleX overrides for the part, composed after Glaze's. */
	styles?: StyleArg
}

type FieldSetOwn = Styled & {
	/** Pins the set to one density step; omitted, the size theme. */
	size?: FieldsetStyleOptions['size']
}

/**
 * UI SDK's `FieldSet` props verbatim (`disabled`, `debug`, `render`,
 * `children`, the `<fieldset>`'s attributes).
 */
export type FieldSetProps = Omit<
	ComponentProps<typeof Sdk.FieldSet>,
	keyof FieldSetOwn
> &
	FieldSetOwn

/**
 * A named group of fields: a frameless `<fieldset>`. `disabled` disables every
 * control inside (but those in its legend) and leaves them out of the form.
 */
export function FieldSet(props: FieldSetProps) {
	const rest = omit(props, 'size', 'styles', 'class', 'style')
	return (
		<Sdk.FieldSet
			{...rest}
			{...withStyleX(
				() => fieldsetStyle({ size: props.size }).root(props.styles),
				props,
			)}
		/>
	)
}

type FieldLegendOwn = Styled & {
	/**
	 * `"title"` (default): a subtitle in the text color. `"label"`: the field
	 * label's look, for a set inside a group of fields.
	 */
	variant?: 'title' | 'label'
}

/**
 * UI SDK's `FieldLegend` props verbatim (`render`, `children`, the `<legend>`'s
 * attributes). Keep it the set's first child.
 */
export type FieldLegendProps = Omit<
	ComponentProps<typeof Sdk.FieldLegend>,
	keyof FieldLegendOwn
> &
	FieldLegendOwn

/** The set's name, its first line; dimmed while the set is disabled. */
export function FieldLegend(props: FieldLegendProps) {
	const rest = omit(props, 'variant', 'styles', 'class', 'style')
	return (
		<Sdk.FieldLegend
			{...rest}
			{...withStyleX(
				() => fieldsetStyle({ legend: props.variant }).legend(props.styles),
				props,
			)}
		/>
	)
}

export type { FieldSetOptions, FieldSetState } from '@ui-sdk/solid/field'
