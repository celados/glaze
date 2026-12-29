import { IconRotateCcw, IconX } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { Hint, Kbd } from './shared'
import { Stop, StopsRoot } from './stops-plan'

const STOPS = [
	{ name: 'Bruges', day: 'Mon' },
	{ name: 'Ghent', day: 'Tue' },
	{ name: 'Antwerp', day: 'Thu' },
	{ name: 'Delft', day: 'Fri' },
	{ name: 'Utrecht', day: 'Sun' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
		width: '100%',
		maxWidth: 236,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		width: '100%',
		boxSizing: 'border-box',
		padding: 4,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
	},
	empty: { display: 'none' },
	item: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		height: 28,
		paddingBlock: 0,
		paddingInline: '10px 4px',
		borderRadius: shape.item,
		cursor: 'default',
		backgroundColor: { default: null, ':focus-visible': colors.card },
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	day: {
		width: 26,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	name: {
		flex: 1,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	remove: {
		display: 'grid',
		placeItems: 'center',
		width: 22,
		height: 22,
		borderRadius: shape.small,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.cardForeground },
		},
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: colors.hover },
		},
		cursor: 'pointer',
		// A pointer reveal of a shortcut the keyboard has (Delete): touch keeps it shown.
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				':is([role="option"]:hover *, [role="option"]:focus-visible *)': 1,
			},
		},
		transitionProperty: 'opacity',
		transitionDuration: motion.fastDuration,
	},
})

/** Delete a stop and focus lands on the next one, not on the page. */
export default function Stops() {
	const [stops, setStops] = createSignal(STOPS)
	const remove = (name: string) =>
		setStops((list) => list.filter((stop) => stop.name !== name))
	const restore = () => setStops(STOPS)
	return (
		<div {...stylex.attrs(s.root)}>
			<StopsRoot
				aria-label="Itinerary"
				onRemove={remove}
				{...stylex.attrs(s.list, stops().length === 0 && s.empty)}
			>
				<For each={stops()} keyed={(stop) => stop.name}>
					{(stop, index) => (
						<Stop value={stop().name} index={index()} {...stylex.attrs(s.item)}>
							<span {...stylex.attrs(s.day)}>{stop().day}</span>
							<span {...stylex.attrs(s.name)}>{stop().name}</span>
							<span
								aria-hidden="true"
								onClick={() => remove(stop().name)}
								{...stylex.attrs(s.remove)}
							>
								<IconX size={14} />
							</span>
						</Stop>
					)}
				</For>
			</StopsRoot>
			<Show
				when={stops().length}
				fallback={
					<button
						type="button"
						onClick={restore}
						{...button({ variant: 'secondary', leadingIcon: true })}
					>
						<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
						Restore the route
					</button>
				}
			>
				<Hint>
					Focus a stop, press <Kbd>Delete</Kbd>
				</Hint>
			</Show>
			<Show when={stops().length > 0 && stops().length < STOPS.length}>
				<button
					type="button"
					onClick={restore}
					{...button({ variant: 'link', size: 'compact' })}
				>
					Restore
				</button>
			</Show>
		</div>
	)
}
