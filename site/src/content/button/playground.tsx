import { Button } from '@celados/glaze/button'
import { IconArrowRight, IconPlus } from '@celados/glaze/icons'

import type { Playground, PlaygroundValues } from '../types'

// FF's button playground (lib/docs/playgrounds/button.tsx): one real `<Button>`
// driven by every option it takes, its code written from the same values. The
// end of the label holds one thing: an icon or a shortcut.

type Variant = 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'destructive'

const LABELS = ['Get started', 'Learn more', 'Deploy', 'Continue', 'Ship it']

/** An emptied label field falls back to the default label. */
const labelOf = (values: PlaygroundValues) =>
	String(values.label).trim() || LABELS[0]!

/** The values the button takes: icon-only leaves no label, so no side glyphs. */
function read(values: PlaygroundValues) {
	const iconOnly = values.iconOnly === true
	return {
		variant: values.variant as Variant,
		size:
			values.size === 'compact' ? ('compact' as const) : ('default' as const),
		iconOnly,
		leading: !iconOnly && values.leading === true,
		trailing: iconOnly ? 'none' : String(values.trailing),
		label: labelOf(values),
		loading: values.loading === true,
		active: values.active === true,
		disabled: values.disabled === true,
	}
}

function ButtonPlayground(props: { values: PlaygroundValues }) {
	const o = () => read(props.values)
	return (
		<Button
			variant={o().variant}
			size={o().size}
			label={o().iconOnly ? undefined : o().label}
			aria-label={o().iconOnly ? o().label : undefined}
			leadingIcon={o().iconOnly || o().leading ? IconPlus : undefined}
			trailingIcon={o().trailing === 'icon' ? IconArrowRight : undefined}
			shortcut={o().trailing === 'shortcut' ? 'mod+k' : undefined}
			loading={o().loading}
			active={o().active}
			disabled={o().disabled}
		/>
	)
}

/** Format a JSX string prop safely when the user types quotes or newlines. */
const jsxStringAttr = (name: string, value: string) =>
	/["\r\n]/.test(value)
		? `${name}={${JSON.stringify(value)}}`
		: `${name}="${value}"`

function code(values: PlaygroundValues) {
	const o = read(values)
	const icons = [
		...(o.iconOnly || o.leading ? ['IconPlus'] : []),
		...(o.trailing === 'icon' ? ['IconArrowRight'] : []),
	]
	const imports = [
		`import { Button } from '@celados/glaze/button'`,
		...(icons.length
			? [`import { ${icons.join(', ')} } from '@celados/glaze/icons'`]
			: []),
	]
	const attrs = [
		...(o.variant !== 'primary' ? [`variant="${o.variant}"`] : []),
		...(o.size === 'compact' ? ['size="compact"'] : []),
		...(o.iconOnly || o.leading ? ['leadingIcon={IconPlus}'] : []),
		...(o.iconOnly
			? [jsxStringAttr('aria-label', o.label)]
			: [jsxStringAttr('label', o.label)]),
		...(o.trailing === 'icon' ? ['trailingIcon={IconArrowRight}'] : []),
		...(o.trailing === 'shortcut' ? ['shortcut="mod+k"'] : []),
		...(o.loading ? ['loading'] : []),
		...(o.active ? ['active'] : []),
		...(o.disabled ? ['disabled'] : []),
	]
	const line = `<Button ${attrs.join(' ')} />`
	const tag =
		line.length <= 72
			? line
			: `<Button\n${attrs.map((a) => `\t${a}`).join('\n')}\n/>`
	return `${imports.join('\n')}\n\n${tag}`
}

const pick = <T,>(list: readonly T[]): T =>
	list[Math.floor(Math.random() * list.length)]!

export default {
	Component: ButtonPlayground,
	controls: [
		{
			key: 'variant',
			label: 'Variant',
			section: 'Button',
			options: [
				{ value: 'primary', label: 'Primary' },
				{ value: 'secondary', label: 'Secondary' },
				{ value: 'tertiary', label: 'Tertiary' },
				{ value: 'ghost', label: 'Ghost' },
				{ value: 'destructive', label: 'Destructive' },
			],
		},
		{
			key: 'size',
			label: 'Size',
			setting: 'size',
			options: [
				{ value: 'compact', label: 'Compact' },
				{ value: 'default', label: 'Default' },
			],
		},
		{
			key: 'label',
			label: 'Label',
			text: true,
			disabled: (values) => values.iconOnly === true,
		},
		{ key: 'iconOnly', label: 'Icon only', toggle: true },
		{
			key: 'leading',
			label: 'Leading icon',
			toggle: true,
			disabled: (values) => values.iconOnly === true,
		},
		{
			key: 'trailing',
			label: 'Trailing',
			disabled: (values) => values.iconOnly === true,
			options: [
				{ value: 'none', label: 'None' },
				{ value: 'icon', label: 'Icon' },
				{ value: 'shortcut', label: 'Shortcut' },
			],
		},
		{ key: 'loading', label: 'Loading', section: 'State', toggle: true },
		{ key: 'active', label: 'Active', toggle: true },
		{ key: 'disabled', label: 'Disabled', toggle: true },
	],
	initial: {
		variant: 'primary',
		label: LABELS[0]!,
		iconOnly: false,
		leading: false,
		trailing: 'none',
		loading: false,
		active: false,
		disabled: false,
	},
	// FF's randomize: no Destructive, a rare icon-only, loading or disabled.
	shuffle: () => ({
		variant: pick(['primary', 'secondary', 'tertiary', 'ghost']),
		size: pick(['compact', 'default']),
		iconOnly: Math.random() > 0.85,
		leading: Math.random() > 0.5,
		trailing: pick(['none', 'none', 'icon', 'shortcut']),
		label: pick(LABELS),
		loading: Math.random() > 0.85,
		active: Math.random() > 0.85,
		disabled: Math.random() > 0.9,
	}),
	code,
	stage: { minHeight: 280 },
} satisfies Playground
