import { Toc } from '@celados/glaze/toc'
import { colors, font, motion, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'
import releases from 'virtual:glaze-changelog'

import { Prose } from './prose'

type Release = (typeof releases)[number]

// FF's changelog view (app/changelog/changelog-view.tsx): each release a
// block 24px in from a timeline, its dot on the title line, a hairline with
// 64px on each side between releases; in a release the title (site title),
// its subtitle line (site subtitle), the meta in body muted, then each kind
// group under a hairline with 40px on each side, its name and count over
// the entries. Space only goes above a block. The releases are also a
// table of contents in the page's left margin, whose current release's dot
// grows a step.
const TITLE_MID = `calc(${size.titleLine} / 2)`
const s = stylex.create({
	timeline: { position: 'relative' },
	list: { display: 'flex', flexDirection: 'column' },
	// The rail's column: the timeline's height, 12px before the page column
	// (whose 24px padding the timeline sits in), so the rail can stay at the
	// middle of the view the whole way down. A phone has no margin for it:
	// there it would crowd the timeline.
	railColumn: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		right: '100%',
		marginRight: 24 + 12,
		pointerEvents: 'none',
		display: { default: 'none', '@media (min-width: 768px)': 'block' },
	},
	rail: {
		position: 'sticky',
		top: '50%',
		transform: 'translateY(-50%)',
		pointerEvents: 'auto',
	},
	release: { position: 'relative', paddingLeft: 24 },
	line: {
		position: 'absolute',
		bottom: 0,
		left: 2,
		width: 1,
		backgroundColor: colors.border,
	},
	lineFirst: { top: TITLE_MID },
	lineRest: { top: 0 },
	dot: {
		position: 'absolute',
		left: 0,
		width: 5,
		height: 5,
		borderRadius: '50%',
		backgroundColor: colors.foreground,
		boxShadow: `0 0 0 3px ${colors.background}`,
		transform: 'translateY(-50%)',
		transitionProperty: 'scale',
		transitionDuration: {
			default: motion.moderateSpringDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	// The release the table of contents marks.
	dotActive: { scale: 1.3 },
	dotFirst: { top: TITLE_MID },
	// Below the divider's 64px + 1px + 64px.
	dotRest: { top: `calc(129px + ${TITLE_MID})` },
	divider: { paddingTop: 64 },
	// Back across the 24px gutter to the line at 2px, so the hairline
	// branches off it.
	hairline: {
		marginLeft: -22,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	divided: { paddingTop: 64 },
	title: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontVariationSettings: font.semibold,
	},
	subtitle: {
		margin: 0,
		marginTop: 8,
		color: colors.foreground,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		fontVariationSettings: font.semibold,
	},
	meta: { marginTop: 8 },
	group: { paddingTop: 40 },
	rule: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	kind: {
		margin: 0,
		paddingTop: 40,
		display: 'flex',
		alignItems: 'baseline',
		gap: 8,
		color: colors.foreground,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		fontVariationSettings: font.semibold,
	},
	count: {
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		fontVariantNumeric: 'tabular-nums',
	},
	entries: { marginTop: 8 },
})

/**
 * The release's subtitle line: its headline, else what kinds of change it
 * carries ("Features and fixes"), else that it changed nothing shipped.
 */
function subtitle(release: Release) {
	if (release.headline) return release.headline
	if (!release.groups.length) return 'Maintenance release'
	const kinds = new Intl.ListFormat('en', { type: 'conjunction' }).format(
		release.groups.map((group) => group.title.toLowerCase()),
	)
	return kinds.charAt(0).toUpperCase() + kinds.slice(1)
}

const tocItems = releases.map((release) => ({
	id: release.version,
	label: release.version,
}))

/** Every release, newest first, on FF's changelog timeline, with its table of contents. */
export function ChangelogTimeline() {
	// The release in view, as the table of contents reads it from the scroll.
	const [active, setActive] = createSignal<string | null>(
		releases[0]?.version ?? null,
	)
	return (
		<div {...stylex.props(s.timeline)}>
			<div {...stylex.props(s.list)}>
				<For each={releases}>
					{(release, i) => (
						<div {...stylex.props(s.release)}>
							<span
								aria-hidden="true"
								{...stylex.props(s.line, i() ? s.lineRest : s.lineFirst)}
							/>
							<span
								aria-hidden="true"
								{...stylex.props(
									s.dot,
									i() ? s.dotRest : s.dotFirst,
									active() === release.version && s.dotActive,
								)}
							/>
							<Show when={i()}>
								<div aria-hidden="true" {...stylex.props(s.divider)}>
									<div {...stylex.props(s.hairline)} />
								</div>
							</Show>
							<section
								id={release.version}
								aria-labelledby={`${release.version}-title`}
								{...stylex.props(i() > 0 && s.divided)}
							>
								<h2 id={`${release.version}-title`} {...stylex.props(s.title)}>
									{release.version}
								</h2>
								<h3 {...stylex.props(s.subtitle)}>{subtitle(release)}</h3>
								<div {...stylex.props(s.meta)}>
									<Prose
										text={
											release.sha
												? `${release.date} · [${release.sha.slice(0, 7)}](${release.url})`
												: release.date
										}
									/>
								</div>
								<For each={release.groups}>
									{(group) => (
										<div {...stylex.props(s.group)}>
											<div aria-hidden="true" {...stylex.props(s.rule)} />
											<h4 {...stylex.props(s.kind)}>
												{group.title}
												<span {...stylex.props(s.count)}>
													{group.entries.length}
												</span>
											</h4>
											<div {...stylex.props(s.entries)}>
												<Prose
													tight
													text={group.entries
														.map((entry) => `- ${entry}`)
														.join('\n')}
												/>
											</div>
										</div>
									)}
								</For>
							</section>
						</div>
					)}
				</For>
			</div>
			<div {...stylex.props(s.railColumn)}>
				<Toc
					aria-label="Releases"
					items={tocItems}
					onActiveChange={setActive}
					styles={s.rail}
				/>
			</div>
		</div>
	)
}
