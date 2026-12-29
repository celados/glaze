import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Button } from '../../src/components/button'
import {
	IconArrowRight,
	IconLoader,
	IconPlus,
	IconSearch,
} from '../../src/components/icons'
import { themes } from '../../src/styles/themes.stylex'
import { colors } from '../../src/styles/tokens.stylex'
import {
	buttonDocsDefaults,
	buttonDocsLabels,
	buttonDocsVariants,
	type ButtonDocsArgs,
} from '../../verification/fluid/docs-data/button'
import { appBrand } from './button-themes.stylex'

// The sections of the FF Button docs page (app/docs/button/page.tsx), built on
// Glaze's `<Button>` component (`src/components/button.tsx`).

const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms))

const s = stylex.create({
	// `w-fit`: the frame hugs the inline row, and the full-width column below
	// inherits exactly that width.
	variants: {
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
		width: 'fit-content',
		maxWidth: '100%',
	},
	row: { display: 'flex', alignItems: 'center', gap: 8 },
	wrapRow: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	full: { width: '100%' },
	region: { padding: 12, borderRadius: 12, backgroundColor: colors.background },
	// A dark band in a page of either mode (imagery, a brand hero).
	night: {
		padding: 16,
		borderRadius: 12,
		backgroundColor: '#0B1020',
		color: '#F5F5F5',
	},
})

export const buttonPlaygroundArgTypes = {
	variant: {
		control: 'select',
		options: ['primary', 'secondary', 'tertiary', 'ghost', 'destructive'],
	},
	size: {
		control: 'select',
		options: ['auto', 'default', 'compact'],
		description: 'auto follows the toolbar size, as FF does until picked.',
	},
	label: { control: 'text' },
} as const

export function ButtonPlayground(props: ButtonDocsArgs) {
	const label = () =>
		props.label.trim() === '' ? buttonDocsLabels[0] : props.label
	return (
		<Button
			variant={props.variant}
			size={props.size === 'auto' ? undefined : props.size}
			label={props.iconOnly ? undefined : label()}
			aria-label={props.iconOnly ? label() : undefined}
			leadingIcon={props.iconOnly || props.leadingIcon ? IconPlus : undefined}
			trailingIcon={
				!props.iconOnly && props.trailingIcon ? IconArrowRight : undefined
			}
			loading={props.loading}
			disabled={props.disabled}
			active={props.active}
		/>
	)
}

export const buttonPlaygroundArgs: ButtonDocsArgs = {
	...buttonDocsDefaults,
}

export function ButtonVariantsExample() {
	return (
		<div {...stylex.props(s.variants)}>
			<div {...stylex.props(s.row)}>
				<For each={buttonDocsVariants}>
					{(item) => <Button variant={item.variant} label={item.label} />}
				</For>
			</div>
			<div {...stylex.props(s.column)}>
				<For each={buttonDocsVariants}>
					{(item) => (
						<Button variant={item.variant} label={item.label} styles={s.full} />
					)}
				</For>
			</div>
		</div>
	)
}

export function ButtonWithIconsExample() {
	return (
		<div {...stylex.props(s.wrapRow)}>
			<Button leadingIcon={IconPlus} label="Create" />
			<Button variant="secondary" trailingIcon={IconArrowRight} label="Next" />
			<Button
				variant="tertiary"
				leadingIcon={IconSearch}
				trailingIcon={IconArrowRight}
				label="Search"
			/>
		</div>
	)
}

export function ButtonLoadingDisabledExample() {
	return (
		<div {...stylex.props(s.wrapRow)}>
			<Button label="Click me" onClick={() => wait(2000)} />
			<Button
				variant="secondary"
				leadingIcon={IconLoader}
				label="Saving"
				loading
			/>
			<Button label="Disabled" disabled />
		</div>
	)
}

/**
 * Glaze only: the same look on links via `render` (`render={(p) => <a {...p}
 * href="/rules" />}`), and the text-only `link` variant.
 */
export function ButtonLinksExample() {
	return (
		<div {...stylex.props(s.wrapRow)}>
			<Button
				trailingIcon={IconArrowRight}
				label="Get started"
				render={(p) => <a {...p} href="#get-started" />}
			/>
			<Button
				variant="tertiary"
				label="Read the docs"
				render={(p) => <a {...p} href="#docs" />}
			/>
			<Button
				variant="link"
				label="Edit rules"
				render={(p) => <a {...p} href="#rules" />}
			/>
			<Button variant="link" label="Show more" />
			<Button
				variant="secondary"
				label="Unavailable"
				disabled
				render={(p) => <a {...p} />}
			/>
		</div>
	)
}

/**
 * Glaze only: the primary action follows `brand.primary` from an app's
 * `createTheme(brand, …)`; unset, it stays FF's ink. A scoped dark region keeps
 * the brand color it was given.
 */
export function ButtonBrandPrimaryExample() {
	return (
		<div {...stylex.props(s.column)}>
			<div data-testid="stock" {...stylex.props(s.wrapRow)}>
				<Button label="Ink primary" />
			</div>
			<div data-testid="brand" {...stylex.props(s.wrapRow, appBrand)}>
				<Button label="Brand primary" />
				<Button active label="Brand active" />
				<Button variant="secondary" label="Secondary" />
			</div>
			<div
				data-testid="dark"
				{...stylex.props(s.wrapRow, ...themes.dark, s.region)}
			>
				<Button label="Ink in a dark region" />
			</div>
		</div>
	)
}

/**
 * Glaze only: `inverse` on a dark band, the same in light and dark mode,
 * without retheming the band (its text and anything else in it keep the page
 * theme). A whole dark panel of controls is still `themes.dark` on the region.
 */
export function ButtonInverseExample() {
	return (
		<div data-testid="night" {...stylex.props(s.wrapRow, s.night)}>
			<span>Ready to ship?</span>
			<Button variant="inverse" label="Deploy" />
			<Button
				variant="inverse"
				trailingIcon={IconArrowRight}
				label="Continue"
			/>
		</div>
	)
}
