import {
	IconChevronLeft,
	IconChevronRight,
	IconGalleryHorizontal,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	fixed,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { DAYS, frameDate, frameLook, LATEST, StripParts } from './film-plan'

const blank = ':is([data-blank] *)'

const s = stylex.create({
	film: {
		containerType: 'inline-size',
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		minWidth: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		minWidth: 0,
	},
	title: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 8,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
	},
	titleIcon: { color: brand.accent },
	name: { display: { default: null, '@container (max-width: 380px)': 'none' } },
	count: {
		marginInlineStart: 'auto',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	countValue: {
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		// Brand ink for text; the accent is a fill color (2.8:1 on white).
		color: stylex.firstThatWorks(brand.text, colors.foreground),
	},
	nav: { display: 'flex', flex: 'none', gap: 4 },
	reel: {
		height: 132,
		borderRadius: shape.container,
		backgroundColor: `color-mix(in oklab, ${fixed.white} 8%, ${fixed.black})`,
		boxShadow: `0 12px 28px -16px ${colors.scrim}`,
		scrollbarWidth: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	// Sprocket holes sit on the body, so they travel with the frames.
	body: {
		backgroundImage: `linear-gradient(to right, ${colors.card} 0 8px, transparent 8px), linear-gradient(to right, ${colors.card} 0 8px, transparent 8px)`,
		backgroundPosition: '5px 4px, 5px calc(100% - 4px)',
		backgroundRepeat: 'repeat-x',
		backgroundSize: '16px 6px',
	},
	frame: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		paddingTop: 14,
	},
	no: {
		alignSelf: 'flex-start',
		height: 12,
		marginBottom: 3,
		paddingInlineStart: 4,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: '12px',
		color: `color-mix(in oklab, ${brand.accent} 70%, ${fixed.white})`,
		opacity: { default: null, [blank]: 0.4 },
	},
	photo: {
		display: 'block',
		width: 58,
		height: 70,
		borderRadius: 3,
		backgroundColor: `color-mix(in oklab, ${fixed.white} 14%, ${fixed.black})`,
		boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${fixed.white} 6%, transparent)`,
		outlineWidth: { default: 0, ':is([data-latest] *)': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.accent,
		outlineOffset: 2,
	},
	date: {
		marginTop: 5,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: `color-mix(in oklab, ${fixed.white} 72%, transparent)`,
		whiteSpace: 'nowrap',
		opacity: { default: null, [blank]: 0.4 },
	},
})

/** A virtualized horizontal reel: arrows, Page Up/Down, Home and End scroll; only the frames in view are rendered. */
export default function FilmStrip() {
	return (
		<StripParts.Root {...stylex.attrs(s.film)}>
			{(state) => (
				<>
					<header {...stylex.attrs(s.head)}>
						<span {...stylex.attrs(s.title)}>
							<IconGalleryHorizontal
								size={16}
								aria-hidden="true"
								{...stylex.attrs(s.titleIcon)}
							/>
							<span {...stylex.attrs(s.name)}>One frame a day</span>
						</span>
						<span {...stylex.attrs(s.count)}>
							<b {...stylex.attrs(s.countValue)}>{state.items.length}</b> of{' '}
							{DAYS} rendered
						</span>
						<span {...stylex.attrs(s.nav)}>
							<StripParts.Nav
								value="prev"
								aria-label="Earlier frames"
								{...button({
									variant: 'secondary',
									size: 'compact',
									iconOnly: true,
								})}
							>
								<IconChevronLeft size={16} aria-hidden="true" />
							</StripParts.Nav>
							<StripParts.Nav
								value="latest"
								{...button({ variant: 'secondary', size: 'compact' })}
							>
								Latest
							</StripParts.Nav>
							<StripParts.Nav
								value="next"
								aria-label="Later frames"
								{...button({
									variant: 'secondary',
									size: 'compact',
									iconOnly: true,
								})}
							>
								<IconChevronRight size={16} aria-hidden="true" />
							</StripParts.Nav>
						</span>
					</header>
					<StripParts.Reel
						aria-label="Frames, January to December"
						{...stylex.attrs(s.reel)}
					>
						<StripParts.Body aria-label="Frames" {...stylex.attrs(s.body)}>
							<For each={state.items} keyed={(item) => item.key}>
								{(item) => (
									<StripParts.Frame
										value={item().key}
										start={item().start}
										{...stylex.attrs(s.frame)}
										data-blank={item().index > LATEST ? '' : undefined}
										data-latest={item().index === LATEST ? '' : undefined}
										aria-label={
											item().index > LATEST
												? `${frameDate.format(Date.UTC(2026, 0, item().index + 1))}, not shot yet`
												: frameDate.format(Date.UTC(2026, 0, item().index + 1))
										}
									>
										<span {...stylex.attrs(s.no)} aria-hidden="true">
											{item().index + 1}
										</span>
										<span
											{...stylex.attrs(s.photo)}
											// The frame's picture: a landscape drawn from its day, content not theme.
											style={
												item().index > LATEST
													? undefined
													: frameLook(item().index)
											}
										/>
										<span {...stylex.attrs(s.date)} aria-hidden="true">
											{frameDate.format(Date.UTC(2026, 0, item().index + 1))}
										</span>
									</StripParts.Frame>
								)}
							</For>
						</StripParts.Body>
					</StripParts.Reel>
				</>
			)}
		</StripParts.Root>
	)
}
