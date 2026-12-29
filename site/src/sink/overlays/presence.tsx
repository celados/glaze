// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §17 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a status popup of our own, from core popup parts (presence-plan.ts), wearing
// Glaze's popover panel, menu rows and button.
import { IconChevronDown } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { menuStyle } from '@celados/glaze/stylex/menu'
import { popoverStyle } from '@celados/glaze/stylex/popover'
import {
	brand,
	colors,
	font,
	size,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { StatusPopup } from './presence-plan'
import { Avatar } from './shared'

type StatusId = 'available' | 'focus' | 'meeting' | 'away'

const presence: { id: StatusId; label: string; until: string }[] = [
	{ id: 'available', label: 'Available', until: '' },
	{ id: 'focus', label: 'Focusing', until: 'until 15:00' },
	{ id: 'meeting', label: 'In a meeting', until: 'for 45 min' },
	{ id: 'away', label: 'Away', until: 'back Monday' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: 14,
		width: '100%',
		maxWidth: 240,
	},
	who: { display: 'flex', alignItems: 'center', gap: 12 },
	avatarWrap: { position: 'relative', display: 'inline-flex' },
	avatar: { width: 46, height: 46, fontSize: typography.fontSize5 },
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		lineHeight: 1.3,
	},
	name: {
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		lineHeight: 1.1,
	},
	role: { fontSize: typography.fontSize4, color: colors.mutedForeground },
	dot: {
		display: 'inline-block',
		flex: 'none',
		width: 8,
		height: 8,
		borderRadius: '50%',
	},
	badge: {
		position: 'absolute',
		right: 0,
		bottom: 1,
		width: 15,
		height: 15,
		boxShadow: `0 0 0 3px ${colors.card}`,
	},
	trigger: { width: '100%', justifyContent: 'flex-start', gap: 8 },
	caret: {
		marginInlineStart: 'auto',
		color: colors.mutedForeground,
	},
	until: {
		fontVariationSettings: font.normal,
		// The trigger's own ink, softened: muted ink on the button's fill drops
		// under 3:1 in dark.
		color: 'color-mix(in oklab, currentColor 72%, transparent)',
	},
	pop: { width: 240 },
	body: { display: 'flex', flexDirection: 'column', gap: 2, padding: 4 },
	option: {
		width: '100%',
		borderWidth: 0,
		font: 'inherit',
		fontSize: size.text,
		color: colors.foreground,
		textAlign: 'start',
		backgroundColor: {
			default: 'transparent',
			':is([aria-pressed="true"])': `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
			':hover': {
				default: null,
				[canHover]: colors.hover,
			},
		},
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	label: { flex: 1 },
	untilSmall: { fontSize: typography.fontSize3 },
})

const tone = stylex.create({
	available: { backgroundColor: success.primary },
	focus: { backgroundColor: warning.primary },
	meeting: { backgroundColor: danger.primary },
	away: { backgroundColor: colors.mutedForeground },
})

/** Open the status popup and pick one; the popup closes with the choice. */
export default function Presence() {
	const [status, setStatus] = createSignal<StatusId>('focus')
	const current = () => presence.find((p) => p.id === status())!
	const pop = popoverStyle()
	const rows = menuStyle()

	return (
		<div {...stylex.props(s.root)}>
			<div {...stylex.props(s.who)}>
				<span {...stylex.props(s.avatarWrap)}>
					<Avatar initials="HN" size="lg" styles={s.avatar} />
					<span
						aria-hidden="true"
						data-status={status()}
						{...stylex.props(s.dot, tone[status()], s.badge)}
					/>
				</span>
				<span {...stylex.props(s.text)}>
					<span {...stylex.props(s.name)}>Hana Novak</span>
					<span {...stylex.props(s.role)}>Infra · Prague</span>
				</span>
			</div>
			<StatusPopup.Root>
				<StatusPopup.Trigger {...button({ variant: 'secondary' }, s.trigger)}>
					<span aria-hidden="true" {...stylex.props(s.dot, tone[status()])} />
					{current().label}
					<Show when={current().until}>
						<span {...stylex.props(s.until)}>{current().until}</span>
					</Show>
					<IconChevronDown aria-hidden="true" {...stylex.props(s.caret)} />
				</StatusPopup.Trigger>
				<StatusPopup.Content {...pop.content(s.pop)} aria-label="Set status">
					<div {...stylex.props(s.body)}>
						<For each={presence}>
							{(p) => (
								<StatusPopup.Close
									{...rows.item(s.option)}
									aria-pressed={p.id === status() ? 'true' : 'false'}
									onClick={() => setStatus(p.id)}
								>
									<span
										aria-hidden="true"
										{...stylex.props(s.dot, tone[p.id])}
									/>
									<span {...stylex.props(s.label)}>{p.label}</span>
									<Show when={p.until}>
										<span {...stylex.props(s.until, s.untilSmall)}>
											{p.until}
										</span>
									</Show>
								</StatusPopup.Close>
							)}
						</For>
					</div>
				</StatusPopup.Content>
			</StatusPopup.Root>
		</div>
	)
}
