import * as stylex from '@stylexjs/stylex'

import { MagneticButton } from '../../patterns/effects/magnetic-button'
import { MetallicButton } from '../../patterns/effects/metallic-button'
import { buttonStyles as m } from '../../patterns/shared/beui-button'
import {
	IconArrowRight,
	IconArrowUpRight,
	IconDownload,
	IconSparkles,
} from '../../src/components/icons'
import { brand } from '../../src/styles/tokens.stylex'
import { button, buttonStyle } from '../../src/stylex/button'

// A scoped theme: one button gets its own primary without a style override.
const crimson = stylex.createTheme(brand, {
	primary: '#B42318',
	primaryForeground: '#FFFFFF',
})

const s = stylex.create({
	// An app's extra style composed after the recipe (it wins conflicts).
	wide: { minWidth: 160 },
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
})

// The `button()` contract on native elements: glyph stroke cue, extra
// styles composed after the recipe, and the look on an anchor. A harness for
// tests/button.spec.ts.
export function ButtonProbe() {
	return (
		<div data-testid="button-probe" {...stylex.props(s.row)}>
			<button type="button" {...button({ trailingIcon: true })}>
				Continue
				<IconArrowRight {...buttonStyle().icon()} />
			</button>
			<button
				type="button"
				{...button({ variant: 'secondary', leadingIcon: true })}
			>
				<IconDownload {...buttonStyle().icon()} />
				Download
			</button>
			<button type="button" {...button({ variant: 'tertiary' }, s.wide)}>
				Wide
			</button>
			<button type="button" {...button({}, crimson)}>
				Scoped primary
			</button>
			<a href="#docs" {...button({ variant: 'secondary' })}>
				Docs
			</a>
			<a href="#rules" {...button({ variant: 'link' })}>
				Edit rules
			</a>
		</div>
	)
}

export function ButtonMetallicPreview() {
	return (
		<div
			data-testid="button-metallic-preview"
			{...stylex.props(m.metallicPreview)}
		>
			<MetallicButton>
				Continue
				<IconArrowUpRight aria-hidden="true" {...stylex.props(m.iconGlyph)} />
			</MetallicButton>
			<MetallicButton size="sm">
				<IconSparkles
					aria-hidden="true"
					{...stylex.props(m.metallicSmallIcon)}
				/>
				Generate
			</MetallicButton>
			<MetallicButton size="icon" aria-label="Magic tools">
				<IconSparkles aria-hidden="true" {...stylex.props(m.iconGlyph)} />
			</MetallicButton>
		</div>
	)
}

export function ButtonMagneticPreview() {
	return (
		<div
			data-testid="button-magnetic-preview"
			{...stylex.props(m.magneticPreview)}
		>
			<MagneticButton strength={0.35} trailingIcon>
				Hover me
				<IconArrowRight {...buttonStyle().icon()} />
			</MagneticButton>
			<MagneticButton variant="secondary" strength={0.25}>
				Subtle pull
			</MagneticButton>
			<MagneticButton variant="tertiary" strength={0.5}>
				Strong pull
			</MagneticButton>
		</div>
	)
}

export function ButtonMetallicPausedProbe() {
	return (
		<div data-testid="button-metallic-paused-probe">
			<MetallicButton paused>Paused</MetallicButton>
		</div>
	)
}
