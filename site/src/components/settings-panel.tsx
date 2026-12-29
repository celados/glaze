import type { StyleXStyles } from '@stylexjs/stylex'

import { IconGithub } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { GITHUB } from '../lib/links'
import { SettingsSentence } from './settings-sentence'

const s = stylex.create({
	// FF's group head: a small label with GitHub on its right, a hairline
	// under it from the label's first letter to the panel's trailing edge.
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		height: 32,
		paddingLeft: 8,
	},
	headTitle: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontWeight: 'normal',
	},
	hairline: {
		height: 1,
		flexShrink: 0,
		marginInline: 8,
		marginBottom: 4,
		backgroundColor: colors.border,
	},
	// 20px on the hairline's 4: the sentence sits 24px under it, as far as the
	// copy button sits under the sentence.
	panelSentence: { paddingTop: 20 },
	// The floating bar's settings (FF's MobileSettings): the heading at the
	// site title size, the star button on its right, the sentence under it.
	mobile: { display: 'flex', flexDirection: 'column', gap: 8 },
	mobileHead: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	mobileTitle: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.title,
		lineHeight: 1,
		fontWeight: 'normal',
		fontVariationSettings: font.semibold,
	},
	// 16px on the column's 8: as far under the heading as the copy button
	// sits under the sentence.
	mobileSentence: { paddingTop: 16 },
	ghost: { color: colors.mutedForeground },
	label: {
		margin: 0,
		flexShrink: 0,
		whiteSpace: 'nowrap',
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	creditLink: {
		color: colors.foreground,
		textDecorationLine: 'underline',
		textUnderlineOffset: 2,
	},
	credit: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	// The label starts where the group label above it does (8px in).
	inset: { paddingLeft: 8 },
})

/** Glaze on GitHub, as FF's star button: a ghost icon button. */
function GitHubButton() {
	return (
		<a
			href={GITHUB}
			rel="external"
			aria-label="View on GitHub"
			{...button(
				{ variant: 'ghost', size: 'compact', iconOnly: true },
				s.ghost,
			)}
		>
			<IconGithub {...buttonStyle().icon()} />
		</a>
	)
}

/**
 * FF's credit line under its panel, carrying Glaze's credit: the design is
 * Fluid Functionalism's, the build Celados'. Every page shows it, pinned under
 * the panel or under the floating bar's settings; the Credits page in the rail
 * has the rest.
 */
export function Credit(props: { inset?: boolean; styles?: StyleXStyles }) {
	return (
		<div
			{...stylex.props(
				s.credit,
				(props.inset ?? true) && s.inset,
				props.styles,
			)}
		>
			<p {...stylex.props(s.label)}>
				Design:{' '}
				<a
					href="https://www.fluidfunctionalism.com"
					rel="external"
					{...stylex.props(s.creditLink)}
				>
					Fluid Functionalism
				</a>
			</p>
			<a
				href="https://github.com/celados"
				rel="external"
				{...button({ variant: 'ghost', size: 'compact' }, s.ghost)}
			>
				Celados
			</a>
		</div>
	)
}

/**
 * The right panel's group (FF's RightPanel aside): "Make them yours", GitHub,
 * a hairline, the settings sentence. The credit is pinned under the panel.
 */
export function SettingsPanel() {
	return (
		<section aria-labelledby="settings-title">
			<div {...stylex.props(s.head)}>
				<h2 id="settings-title" {...stylex.props(s.headTitle)}>
					Make them yours
				</h2>
				<GitHubButton />
			</div>
			<div aria-hidden="true" {...stylex.props(s.hairline)} />
			<SettingsSentence styles={s.panelSentence} />
		</section>
	)
}

/**
 * The settings as the floating bar's menu shows them (FF's MobileSettings):
 * "Make them yours", the star button, and the sentence starting under the
 * heading (no group label to line up with), the credit under the copy button.
 */
export function MobileSettings(props: { styles?: StyleXStyles }) {
	return (
		<section
			aria-labelledby="mobile-settings-title"
			{...stylex.props(s.mobile, props.styles)}
		>
			<div {...stylex.props(s.mobileHead)}>
				<h2 id="mobile-settings-title" {...stylex.props(s.mobileTitle)}>
					Make them yours
				</h2>
				<GitHubButton />
			</div>
			<SettingsSentence
				inset={false}
				styles={s.mobileSentence}
				credit={<Credit inset={false} />}
			/>
		</section>
	)
}
