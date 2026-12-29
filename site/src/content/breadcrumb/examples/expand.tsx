import { IconChevronRight, IconMoreHorizontal } from '@celados/glaze/icons'
import { breadcrumb } from '@celados/glaze/stylex/breadcrumb'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	reset: {
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		cursor: 'pointer',
		color: colors.mutedForeground,
		fontSize: 12,
		textDecorationLine: 'underline',
		textUnderlineOffset: 2,
	},
})

const trail = [
	'Home',
	'Documentation',
	'Building blocks',
	'Navigation',
	'Components',
]

/** A step's path: the steps up to it. */
const path = (label: string) =>
	label === 'Home'
		? '/'
		: `/${trail
				.slice(1, trail.indexOf(label) + 1)
				.map((step) => step.toLowerCase().replace(/ /g, '-'))
				.join('/')}`

// The ellipsis is a plain button: pressing it puts the hidden steps back.
export default function BreadcrumbExpand() {
	const b = breadcrumb()
	const [expanded, setExpanded] = createSignal(false)
	const shown = () =>
		expanded() ? trail : [trail[0]!, trail[trail.length - 1]!]
	return (
		<div {...stylex.attrs(s.column)}>
			<nav aria-label="Breadcrumb" {...b.root()}>
				<ol {...b.list()}>
					<For each={shown()}>
						{(label, i) => (
							<>
								<Show when={!expanded() && i() === 1}>
									<li {...b.item()}>
										<button
											type="button"
											aria-label="Show full path"
											onClick={() => setExpanded(true)}
											{...b.link()}
										>
											<IconMoreHorizontal
												aria-hidden="true"
												{...b.ellipsis()}
											/>
											<IconChevronRight aria-hidden="true" {...b.separator()} />
										</button>
									</li>
								</Show>
								<li {...b.item()}>
									<a href={path(label)} {...b.link()}>
										<span {...b.label()}>{label}</span>
										<IconChevronRight aria-hidden="true" {...b.separator()} />
									</a>
								</li>
							</>
						)}
					</For>
					<li {...b.item()}>
						<span aria-current="page" {...b.page()}>
							<span {...b.label()}>Breadcrumb</span>
							<IconChevronRight aria-hidden="true" {...b.separator()} />
						</span>
					</li>
				</ol>
			</nav>
			<Show when={expanded()}>
				<button
					type="button"
					onClick={() => setExpanded(false)}
					{...stylex.attrs(s.reset)}
				>
					Collapse again
				</button>
			</Show>
		</div>
	)
}
