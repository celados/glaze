import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { Button as SdkButton } from '@ui-sdk/solid/button'
import { createSignal } from 'solid-js'

import type { ButtonDocsArgs } from '../../verification/fluid/docs-data/button'

import { Button } from '../../src/components/button'
import {
	IconArrowRight,
	IconPlus,
	IconSearch,
	IconSettings,
} from '../../src/components/icons'
import { sizes } from '../../src/styles/sizes.stylex'
import { badge } from '../../src/stylex/badge'
import { button, buttonStyle } from '../../src/stylex/button'
import {
	ButtonBrandPrimaryExample,
	ButtonInverseExample,
	ButtonLinksExample,
	ButtonLoadingDisabledExample,
	ButtonPlayground,
	buttonPlaygroundArgs,
	buttonPlaygroundArgTypes,
	ButtonVariantsExample,
	ButtonWithIconsExample,
} from './button-docs'
import { fluidStory } from './fluid-story'
import { Readout } from './input-story'
import { reviewStory } from './review-stage'

const meta = { title: 'Fluid/Button' } satisfies Meta

export default meta

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	narrow: { maxWidth: 120 },
	dimmed: { opacity: 0.6 },
	darkBand: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
		padding: 12,
		borderRadius: 10,
		backgroundColor: '#0B1020',
		color: '#F5F5F5',
	},
})

export const Playground = reviewStory<ButtonDocsArgs>(
	(args) => <ButtonPlayground {...args} />,
	{
		case: 'docs-button',
		args: buttonPlaygroundArgs,
		argTypes: buttonPlaygroundArgTypes,
	},
)
export const Variants = reviewStory(() => <ButtonVariantsExample />, {
	case: 'docs-button-variants',
})
export const WithIcons = reviewStory(() => <ButtonWithIconsExample />, {
	case: 'docs-button-with-icons',
})
export const LoadingAndDisabled = reviewStory(
	() => <ButtonLoadingDisabledExample />,
	{
		case: 'docs-button-loading-disabled',
	},
)
LoadingAndDisabled.storyName = 'Loading & Disabled'
/** Glaze only: `<Button render>` on anchors, and the text-only `link` variant. */
export const Links = reviewStory(() => <ButtonLinksExample />, {
	case: 'docs-button-links',
})
/** Glaze only: the primary action follows an app's `brand.primary`. */
export const BrandPrimary = reviewStory(() => <ButtonBrandPrimaryExample />, {
	case: 'docs-button-brand-primary',
})
/** Glaze only: `inverse`, one action on a dark surface in either mode. */
export const Inverse = reviewStory(() => <ButtonInverseExample />, {
	case: 'docs-button-inverse',
})
export const Fixture = fluidStory('fluid-button', 'default')
export const Loading = fluidStory('fluid-button', 'loading')

/**
 * The three button sizes (`compact`, `default`, `large`), including icon-side
 * padding, icon-only squares, shortcuts, links, and `size="large"` inside a
 * `sizes.compact` region.
 */
export const Sizes = reviewStory(
	() => (
		<div data-testid="button-sizes" {...stylex.props(s.column)}>
			<div data-row="compact" {...stylex.props(s.row)}>
				<Button size="compact" label="Compact" data-key="compact-plain" />
				<Button
					size="compact"
					variant="secondary"
					leadingIcon={IconPlus}
					label="Add"
				/>
				<Button
					size="compact"
					variant="tertiary"
					leadingIcon={IconSettings}
					aria-label="Compact settings"
				/>
			</div>
			<div data-row="default" {...stylex.props(s.row)}>
				<Button size="default" label="Default" data-key="default-plain" />
				<Button
					size="default"
					variant="secondary"
					leadingIcon={IconPlus}
					label="Add"
				/>
				<Button
					size="default"
					variant="tertiary"
					leadingIcon={IconSettings}
					aria-label="Default settings"
				/>
			</div>
			<div data-row="large" {...stylex.props(s.row)}>
				<Button size="large" label="Start free trial" data-key="large-plain" />
				<Button
					size="large"
					variant="primary"
					trailingIcon={IconArrowRight}
					label="Get started"
					data-key="large-trailing"
				/>
				<Button
					size="large"
					variant="secondary"
					leadingIcon={IconPlus}
					label="Create project"
					data-key="large-leading"
				/>
				<Button
					size="large"
					variant="tertiary"
					leadingIcon={IconSettings}
					aria-label="Large settings"
					data-key="large-icon-only"
				/>
				<Button
					size="large"
					variant="secondary"
					label="Command"
					shortcut="mod+k"
					data-key="large-shortcut"
				/>
				<Button
					size="large"
					variant="link"
					trailingIcon={IconArrowRight}
					label="Read the guide"
					data-key="large-link"
					render={(p) => <a {...p} href="#guide" />}
				/>
			</div>
			<div
				data-row="large-in-compact"
				{...stylex.props(...sizes.compact, s.row)}
			>
				<Button
					size="large"
					label="Large in compact"
					data-key="large-in-compact"
				/>
				<Button variant="secondary" label="Region compact" />
			</div>
		</div>
	),
	{ case: 'fluid-button', mode: 'sizes' },
)

/**
 * `wrap`: relaxes nowrap and the fixed height so long labels wrap onto multiple
 * lines inside narrow (phone-width) containers without overflowing, while
 * single-line labels keep their exact control height.
 */
export const Wrapped = reviewStory(
	() => (
		<div data-testid="wrapped-buttons" {...stylex.props(s.column)}>
			<div
				data-case="narrow-240"
				style={{ width: '240px' }}
				{...stylex.props(s.column)}
			>
				<Button
					wrap
					label="Download the Excel route planning template and sample dataset"
					data-key="wrap-primary"
				/>
				<Button
					wrap
					variant="secondary"
					leadingIcon={IconPlus}
					trailingIcon={IconArrowRight}
					label="Clean CSV addresses and validate postal codes"
					data-key="wrap-icons"
				/>
				<Button
					wrap
					size="large"
					trailingIcon={IconArrowRight}
					label="Start your 14-day team trial with unlimited stops"
					data-key="wrap-large"
				/>
				<a
					href="#template"
					data-key="wrap-bare-link"
					{...button({ variant: 'tertiary', wrap: true })}
				>
					Open the route planning template in your browser
				</a>
				<Button
					wrap
					variant="link"
					label="Read the full CSV address formatting specification"
					data-key="wrap-link-variant"
					render={(p) => <a {...p} href="#spec" />}
				/>
			</div>
			<div data-row="single-line" {...stylex.props(s.row)}>
				<Button label="Save changes" data-key="single-plain" />
				<Button wrap label="Save changes" data-key="single-wrap" />
			</div>
		</div>
	),
	{ case: 'fluid-button', mode: 'wrapped' },
)
/**
 * Shortcuts across variants (including `inverse` and `destructive`), bare glyph
 * alignment on `button()`, link + icon hover, and descender-safe truncation.
 */
export const SlotsAndAlignment = reviewStory(
	() => (
		<div data-testid="slots-and-alignment" {...stylex.props(s.column)}>
			<div data-testid="shortcuts" {...stylex.props(s.row)}>
				<Button label="Add" shortcut="mod+enter" />
				<Button variant="secondary" label="Search" shortcut="mod+k" />
				<Button variant="tertiary" label="Save" shortcut="ctrl+s" />
				<Button variant="destructive" label="Delete" shortcut="mod+backspace" />
			</div>
			<div {...stylex.props(s.darkBand)}>
				<Button variant="inverse" label="Deploy" shortcut="mod+enter" />
			</div>
			<div data-testid="bare-glyph" {...stylex.props(s.row)}>
				<a
					href="#settings"
					data-key="bare-link-compact"
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					<IconSettings size={14} aria-hidden="true" />
					Settings
				</a>
				<Button
					variant="secondary"
					size="compact"
					leadingIcon={IconSettings}
					label="Settings"
					data-key="component-link-compact"
					render={(p) => <a {...p} href="#settings" />}
				/>
				<Button
					variant="link"
					leadingIcon={IconSettings}
					label="Link with icon"
					data-key="link-with-icon"
					render={(p) => <a {...p} href="#link-icon" />}
				/>
			</div>
			<div data-testid="truncation" {...stylex.props(s.row)}>
				<Button
					variant="secondary"
					leadingIcon={IconSearch}
					label="Gjpqy Ångström"
					data-key="descenders"
				/>
				<Button
					variant="secondary"
					leadingIcon={IconSearch}
					label="Gjpqy Ångström very long label"
					styles={s.narrow}
					data-key="truncated"
				/>
			</div>
		</div>
	),
	{ case: 'fluid-button', mode: 'slots' },
)

/** Composed from the public layers: `@ui-sdk/solid/button` + `buttonStyle()`. */
export const Composed = reviewStory(
	() => {
		const [count, setCount] = createSignal(0)
		const b = buttonStyle({
			variant: 'secondary',
			leadingIcon: true,
			trailingIcon: true,
		})
		return (
			<div data-testid="composed" {...stylex.props(s.row)}>
				<SdkButton {...b.root()} onClick={() => setCount((c) => c + 1)}>
					<IconPlus aria-hidden="true" {...b.icon()} />
					<span {...b.label()}>Composed ({count()})</span>
					<IconArrowRight aria-hidden="true" {...b.icon()} />
				</SdkButton>
			</div>
		)
	},
	{ case: 'fluid-button', mode: 'composed' },
)

/** Keyboard, focusableWhenDisabled, forms, and link semantics for conformance. */
export const Semantics = reviewStory(
	() => {
		const [presses, setPresses] = createSignal(0)
		const [submitted, setSubmitted] = createSignal('')
		const [loading, setLoading] = createSignal(false)
		return (
			<div data-testid="semantics" {...stylex.props(s.column)}>
				<div {...stylex.props(s.row)}>
					<Button label="Trigger" onClick={() => setPresses((n) => n + 1)} />
					<div data-testid="press-receipt">
						<Readout name="presses" label="Presses">
							{presses()}
						</Readout>
					</div>
					<Button label="Disabled" disabled />
					<Button
						label="Focusable disabled"
						disabled
						focusableWhenDisabled
						onClick={() => setPresses((n) => n + 1)}
					/>
					<Button
						label="External loading"
						loading={loading()}
						onClick={() => setPresses((n) => n + 1)}
					/>
					<Button
						variant="ghost"
						label="Toggle loading"
						onClick={() => setLoading((v) => !v)}
					/>
					<Button
						label="Docs link"
						onClick={(event) => {
							event.preventDefault()
							setPresses((n) => n + 1)
						}}
						render={(p) => <a {...p} href="#docs" />}
					/>
					<Button
						label="Disabled link"
						disabled
						render={(p) => <a {...p} href="#disabled" />}
					/>
				</div>
				<form
					onSubmit={(event) => {
						event.preventDefault()
						setSubmitted(String(new FormData(event.currentTarget).get('who')))
					}}
					{...stylex.props(s.row)}
				>
					<input aria-label="Who" name="who" defaultValue="Ada" />
					<Button type="submit" label="Subscribe" />
					<Button type="reset" variant="secondary" label="Reset" />
					<div data-testid="submit-receipt">
						<Readout name="submitted" label="Submitted">
							{submitted()}
						</Readout>
					</div>
				</form>
			</div>
		)
	},
	{ case: 'fluid-button', mode: 'semantics' },
)

/**
 * A working button holds its rest fill (`aria-busy`, not disabled), and one
 * whose popup is open holds the pressed look; a dialog's trigger does not.
 */
export const HeldStates = reviewStory(
	() => (
		<div data-testid="held-states" {...stylex.props(s.row)}>
			<button
				type="button"
				aria-busy="true"
				data-key="busy"
				{...button({ variant: 'tertiary' })}
			>
				Working
			</button>
			<button
				type="button"
				aria-haspopup="menu"
				aria-expanded="true"
				data-key="menu-open"
				{...button({ variant: 'tertiary' })}
			>
				Menu open
			</button>
			<button
				type="button"
				aria-haspopup="menu"
				aria-expanded="false"
				data-key="menu-closed"
				{...button({ variant: 'tertiary' })}
			>
				Menu closed
			</button>
			<button
				type="button"
				aria-haspopup="dialog"
				aria-expanded="true"
				data-key="dialog-open"
				{...button({ variant: 'tertiary' })}
			>
				Dialog open
			</button>
		</div>
	),
	{ case: 'fluid-button', mode: 'held' },
)

// Every press of the Pending story waits on one shared Promise; Settle
// resolves it, so a spec holds the buttons pending as long as it looks.
let settle: () => void = () => {}
const work = () =>
	new Promise<void>((resolve) => {
		const previous = settle
		settle = () => {
			previous()
			resolve()
		}
	})

/**
 * `<Button>` (and UI SDK's Button with `button()`) stays pending (`aria-busy`)
 * while the Promise its `onClick` returned runs: the whole content stays for
 * the width, faded, and the CSS spinner turns in its place. Settle ends the
 * wait.
 */
export const Pending = reviewStory(
	() => {
		const count = badge()
		return (
			<div data-testid="pending" {...stylex.props(s.row)}>
				<Button data-key="primary" label="Save changes" onClick={work} />
				<Button
					data-key="ghost"
					variant="ghost"
					label="Resend code"
					onClick={work}
				/>
				<Button
					data-key="secondary"
					variant="secondary"
					leadingIcon={IconPlus}
					label="Add seat"
					onClick={work}
				/>
				<Button
					data-key="icon"
					variant="tertiary"
					leadingIcon={IconPlus}
					aria-label="Add"
					onClick={work}
				/>
				<Button
					data-key="keycaps"
					variant="secondary"
					leadingIcon={IconPlus}
					label="Search"
					shortcut="mod+k"
					onClick={work}
				/>
				<SdkButton
					data-key="count"
					{...button({ variant: 'ghost' })}
					onClick={work}
				>
					<span>Assignees</span>
					<span {...count.root()}>
						<span {...count.label()}>3</span>
					</span>
				</SdkButton>
				<Button
					data-key="settle"
					variant="link"
					label="Settle"
					onClick={() => settle()}
				/>
			</div>
		)
	},
	{ case: 'fluid-button', mode: 'pending' },
)

/**
 * What an app puts in a busy `button()` gives way to the spinner even with an
 * `opacity` of its own; `busyContent` keeps it, and so does any other busy
 * element.
 */
export const BusyChildren = reviewStory(
	() => (
		<div data-testid="busy-children" {...stylex.props(s.row)}>
			<button
				type="button"
				aria-busy="true"
				data-key="dimmed"
				{...button({ variant: 'secondary' })}
			>
				Assignees <span {...stylex.props(s.dimmed)}>3</span>
			</button>
			<button
				type="button"
				aria-busy="true"
				data-key="busy-content"
				{...button({ variant: 'secondary', busyContent: true })}
			>
				Uploading <span {...stylex.props(s.dimmed)}>40%</span>
			</button>
			<Button
				loading
				data-key="own-parts"
				variant="secondary"
				leadingIcon={IconPlus}
				label="Search"
				shortcut="mod+k"
			/>
			<div aria-busy="true" data-key="region" {...stylex.props(s.row)}>
				<span {...stylex.props(s.dimmed)}>Loading rows</span>
				<Button variant="secondary" label="Cancel" shortcut="esc" />
			</div>
		</div>
	),
	{ case: 'fluid-button', mode: 'busy-children' },
)
