import * as stylex from '@stylexjs/stylex'

import { brand, colors, shape, size } from './tokens.stylex'

// Field's choice card (docs/ui-sdk-migration/components/field.md, "Contract
// for controls in a Field"): a `FieldLabel` around a whole horizontal `Field`
// (UI SDK's "label wrapping a field"), Fluid Functionalism's FieldLabel card.
// It is generic over the choice control inside (a checkbox now, a radio or a
// switch next): every state is a selector on Field's attributes (UI SDK's
// `data-slot="field"`, `data-disabled`, `data-invalid`) and the control's
// documented ARIA state (`aria-checked`, `:focus-visible` on the element that
// carries it), never on a control's own slot. Field composes `card` on every
// `FieldLabel`; its values apply only while the label wraps a field, so a plain
// label is untouched.
//
// The card's looks, by state:
// - rest: a 1px border, `size.px` padding on every side, the container radius;
// - hover: the hover fill (the label's hover also reaches its control, so the
//   control lights itself);
// - focus: a 1px focus ring while the control has keyboard focus (the control
//   steps its own ring aside under `[data-slot="field-label"] >
//   [data-slot="field"]`, in its own recipe);
// - checked: the border at the foreground's 40% (FF's focus line); mixed
//   keeps the rest border, as on the old build;
// - invalid: the frame is unchanged; the control and the error show it, and
//   the title stays in the foreground (Field's label recipe exempts a card's
//   title from the invalid colour);
// - disabled: the frame is unchanged; the contents dim, each element once:
//   Field's text parts at 0.5 (Field's recipes), the control's box at 0.25
//   (`choiceControlStyles.dim`).
//
// StyleX replaces a property whole when two recipes set it, so `card` sets only
// properties Field's label recipe does not; the card's full width, pointer and
// fades are conditions in that recipe (./field-parts.stylex.ts), under the same
// selector.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
// A label around a whole field.
const card = ':has(> [data-slot="field"])'
const cardOnly = <V>(value: V) => ({ default: null, [card]: value })
// The choice control inside: the element carrying `aria-checked`.
// Checked only: a mixed control keeps the rest border (the old card's look).
const controlChecked = ':has([aria-checked="true"])'
const controlFocus = ':has([aria-checked]:focus-visible)'
// A disabled control on its own, and inside a disabled field.
const disabledAlone =
	':is([data-disabled]):not(:is([data-slot="field"][data-disabled] *))'
const disabledInField =
	':is([data-disabled]):is([data-slot="field"][data-disabled] *)'
// A choice card's checked border: the foreground at 40% (FF's focus line).
const strongLine = () =>
	`color-mix(in oklab, ${colors.foreground} 40%, transparent)`

/** A `FieldLabel` around a whole `Field`: the choice card's frame. */
export const choiceCardStyles = stylex.create({
	card: {
		boxSizing: cardOnly('border-box'),
		padding: cardOnly(size.px),
		borderWidth: cardOnly(1),
		borderStyle: cardOnly('solid'),
		borderColor: {
			default: null,
			[card]: {
				default: colors.border,
				[controlChecked]: strongLine(),
				[forced]: 'CanvasText',
			},
		},
		borderRadius: cardOnly(shape.container),
		backgroundColor: {
			default: null,
			[`${card}:hover`]: { default: null, [canHover]: colors.hover },
		},
		boxShadow: {
			default: null,
			[card]: {
				default: null,
				[controlFocus]: `0 0 0 1px ${brand.focusRing}`,
			},
		},
		outlineStyle: {
			default: null,
			[forced]: {
				default: null,
				[`${card}${controlFocus}`]: 'solid',
			},
		},
		outlineWidth: { default: null, [forced]: 2 },
		outlineColor: { default: null, [forced]: 'Highlight' },
	},
})

/**
 * A choice control's disabled dimming (a bare checkbox square now, a radio or a
 * switch next), composed by the control on its box after its own recipe: one
 * opacity on the box (its mark inherits it), 0.5 on its own and 0.25 inside a
 * disabled field (the old Field 0.5 × control 0.5, written as one value). The
 * field never dims its root; its text parts dim themselves at 0.5, and a card's
 * frame not at all.
 */
export const choiceControlStyles = stylex.create({
	dim: {
		// Exclusive states (a `when.ancestor` condition sorts below a plain one,
		// so it could not outrank it).
		opacity: {
			default: null,
			[disabledAlone]: 0.5,
			[disabledInField]: 0.25,
		},
		pointerEvents: { default: null, ':is([data-disabled])': 'none' },
	},
})
