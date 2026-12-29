import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Separator } from '../../src/components/separator'
import { colors, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'

// Separator states on UI SDK's Separator with Glaze's hairline
// (docs/ui-sdk-migration/components/separator.md). The e2e is
// tests/storybook/separator.spec.ts and tests/conformance/separator.contract.ts.

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12, width: 320 },
	row: { display: 'flex', alignItems: 'center', gap: 12 },
	stat: { display: 'flex', flexDirection: 'column', gap: 2 },
	hint: { color: colors.mutedForeground, fontSize: size.caption },
	grow: { flexGrow: 1 },
	dl: { display: 'flex', justifyContent: 'space-between', margin: 0 },
	dd: { margin: 0 },
	link: { color: colors.foreground, fontSize: size.text },
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 280,
		paddingBlock: 8,
		borderRadius: 12,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	cardRow: { paddingInline: 12 },
	appStyle: { height: 2 },
})

/** Between a profile's header and its bio. */
export function SeparatorProfile() {
	return (
		<div {...stylex.props(s.stack)}>
			<div {...stylex.props(s.stat)}>
				<h3>Hollis Grant</h3>
				<p {...stylex.props(s.hint)}>hollis@example.com</p>
			</div>
			<Separator data-testid="profile" />
			<p>Designs the billing and onboarding flows.</p>
		</div>
	)
}

/** `orientation="vertical"` between links in a row. */
export function SeparatorVertical() {
	return (
		<nav aria-label="Legal" {...stylex.props(s.row)}>
			<a href="#privacy" {...stylex.props(s.link)}>
				Privacy
			</a>
			<Separator orientation="vertical" />
			<a href="#terms" {...stylex.props(s.link)}>
				Terms
			</a>
			<Separator orientation="vertical" />
			<a href="#cookies" {...stylex.props(s.link)}>
				Cookies
			</a>
		</nav>
	)
}

const stats = [
	['24', 'Projects'],
	['1,280', 'Followers'],
	['312', 'Following'],
] as const

/** A vertical line runs the full height of a number and its label. */
export function SeparatorStacked() {
	return (
		<div {...stylex.props(s.row)} data-testid="stats">
			<For each={stats}>
				{([value, label], index) => (
					<>
						{index() > 0 && <Separator orientation="vertical" />}
						<div {...stylex.props(s.stat)}>
							<span>{value}</span>
							<span {...stylex.props(s.hint)}>{label}</span>
						</div>
					</>
				)}
			</For>
		</div>
	)
}

const details = [
	['Plan', 'Pro'],
	['Seats', '8 of 10'],
	['Renews', 'December 1, 2026'],
] as const

/** Between rows of details; `inset` keeps a gap from the card's edges. */
export function SeparatorRows() {
	return (
		<div {...stylex.props(s.card)}>
			<For each={details}>
				{([term, value], index) => (
					<>
						{index() > 0 && <Separator inset />}
						<dl {...stylex.props(s.dl, s.cardRow)}>
							<dt>{term}</dt>
							<dd {...stylex.props(s.dd)}>{value}</dd>
						</dl>
					</>
				)}
			</For>
		</div>
	)
}

/** `decorative`: the word "or" already divides; screen readers skip the lines. */
export function SeparatorDecorative() {
	return (
		<div {...stylex.props(s.stack)}>
			<button type="button" {...button()}>
				Sign in with passkey
			</button>
			<div {...stylex.props(s.row)}>
				<Separator decorative styles={s.grow} data-testid="or-line" />
				<span {...stylex.props(s.hint)}>or</span>
				<Separator decorative styles={s.grow} />
			</div>
			<button type="button" {...button({ variant: 'secondary' })}>
				Email me a link
			</button>
		</div>
	)
}

/** `strong`: the full border ink. */
export function SeparatorStrong() {
	return (
		<div {...stylex.props(s.stack)}>
			<span>Hairline</span>
			<Separator data-testid="hairline" />
			<span>Strong</span>
			<Separator strong data-testid="strong" />
		</div>
	)
}

/**
 * `label`: FF's FieldSeparator, text between two rules; named by its label,
 * or read as text when `decorative`.
 */
export function SeparatorLabelled() {
	return (
		<div {...stylex.props(s.stack)}>
			<span>Work email</span>
			<Separator label="Or continue with" data-testid="labelled" />
			<span>Continue with SSO</span>
			<Separator
				label="Decorative"
				decorative
				data-testid="labelled-decorative"
			/>
		</div>
	)
}

/** Native attributes, `class`, `style`, `styles` and `render` (an `<hr>`). */
export function SeparatorNativeProps() {
	return (
		<div {...stylex.props(s.stack)}>
			<span>Above</span>
			<Separator
				id="native-line"
				data-testid="native"
				class="app-line"
				style={{ opacity: '0.5' }}
				styles={s.appStyle}
				render={(props) => <hr {...props} />}
			/>
			<span>Below</span>
		</div>
	)
}
