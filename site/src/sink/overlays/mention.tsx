// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §10 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a HoverCard on a mention.
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@celados/glaze/hover-card'
import { IconClock } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
} from '@celados/glaze/tokens.stylex'
import { success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

import { Avatar } from './shared'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	comment: {
		width: '100%',
		maxWidth: 252,
		paddingBlock: '14px 16px',
		paddingInline: 16,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	head: { display: 'flex', alignItems: 'center', gap: 8 },
	who: { fontSize: 13.5, fontVariationSettings: font.semibold },
	when: {
		marginInlineStart: 'auto',
		fontSize: 12,
		color: colors.mutedForeground,
	},
	body: {
		marginBlock: '10px 0',
		fontSize: 14.5,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
	mention: {
		paddingBlock: 1,
		paddingInline: 3,
		borderRadius: 5,
		backgroundColor: {
			default: `color-mix(in oklab, ${brand.accent} 11%, transparent)`,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklab, ${brand.accent} 20%, transparent)`,
			},
			':is([data-open])': `color-mix(in oklab, ${brand.accent} 20%, transparent)`,
		},
		color: brand.text,
		fontVariationSettings: font.semibold,
		textDecoration: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'background-color',
		transitionDuration: motion.fastDuration,
	},
	card: { width: 220, fontSize: 14, lineHeight: 1.45 },
	cardHead: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		marginBottom: 10,
	},
	name: {
		fontSize: 14.5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	role: { fontSize: 12.5, color: colors.mutedForeground },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		marginTop: 6,
		fontSize: 13,
		color: colors.mutedForeground,
	},
	rowIcon: { width: 14, height: 14, flex: 'none' },
	dot: {
		flex: 'none',
		width: 7,
		height: 7,
		marginInline: 3,
		borderRadius: '50%',
		backgroundColor: success.primary,
	},
})

/** Hovering or focusing @lena opens her card after a short pause. */
export default function Mention() {
	return (
		<article {...stylex.props(s.comment)}>
			<header {...stylex.props(s.head)}>
				<Avatar initials="RS" />
				<span {...stylex.props(s.who)}>Ravi Shah</span>
				<span {...stylex.props(s.when)}>4m</span>
			</header>
			<div {...stylex.props(s.body)}>
				Retry budgets are per tenant now.{' '}
				<HoverCard delay={250}>
					<HoverCardTrigger
						href="#lena-fischer"
						onClick={(event) => event.preventDefault()}
						{...stylex.props(s.mention)}
					>
						@lena
					</HoverCardTrigger>
					<HoverCardContent sideOffset={10} collisionPadding={12}>
						<div {...stylex.props(s.card)}>
							<div {...stylex.props(s.cardHead)}>
								<Avatar initials="LF" size="lg" />
								<div>
									<div {...stylex.props(s.name)}>Lena Fischer</div>
									<div {...stylex.props(s.role)}>Platform · Berlin</div>
								</div>
							</div>
							<div {...stylex.props(s.row)}>
								<IconClock aria-hidden="true" {...stylex.props(s.rowIcon)} />
								16:42 local time
							</div>
							<div {...stylex.props(s.row)}>
								<span aria-hidden="true" {...stylex.props(s.dot)} />
								On call until Friday
							</div>
						</div>
					</HoverCardContent>
				</HoverCard>{' '}
				can you sanity-check the alert thresholds?
			</div>
		</article>
	)
}
