import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '../../src/components/table'
import { colors, font, shape, size } from '../../src/styles/tokens.stylex'
import {
	scrollbarsDocsCaptions,
	scrollbarsDocsCities,
	scrollbarsDocsFrame,
	scrollbarsDocsMetric,
	scrollbarsDocsMonths,
	scrollbarsDocsReleases,
} from '../../verification/fluid/docs-data/scrollbars'

// Every demo of the FF Scrollbars docs page (app/docs/scrollbars/page.tsx);
// reference cases: the removed FF reference app's docs/scrollbars.tsx.

const s = stylex.create({
	// FF `flex flex-row gap-6 items-start`
	problem: {
		display: 'flex',
		flexDirection: 'row',
		gap: 24,
		alignItems: 'flex-start',
	},
	// FF `flex flex-col gap-2`
	panel: { display: 'flex', flexDirection: 'column', gap: 8 },
	// FF `border border-border` + the shape's container radius
	box: {
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
	},
	h56w64: { height: 224, width: 256 },
	h64w72: { height: 256, width: 288 },
	// FF `h-56 w-64 overflow-y-auto` (the native-overflow half of the problem)
	// oxlint-disable-next-line glaze-repo/native-scroll -- the platform's bar, shown on purpose as the problem ScrollArea solves (data-native-scrollbar-demo exempts it from tests/native-scrollbars.ts)
	native: { overflowY: 'auto', boxSizing: 'border-box' },
	// FF `flex flex-col p-3`
	rows: { display: 'flex', flexDirection: 'column', padding: 12 },
	// FF `px-3 py-2 text-body text-foreground whitespace-nowrap`
	row: {
		paddingInline: 12,
		paddingBlock: 8,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.foreground,
		whiteSpace: 'nowrap',
	},
	// FF `text-caption text-muted-foreground text-center`
	caption: {
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: 1.5,
		color: colors.mutedForeground,
		textAlign: 'center',
	},
	// FF `flex gap-2 p-3 w-max`
	months: { display: 'flex', gap: 8, padding: 12, width: 'max-content' },
	// FF `flex items-center justify-center h-20 w-28 shrink-0 border
	// border-border text-body text-foreground` + the shape's bg radius
	month: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		height: 80,
		width: 112,
		flexShrink: 0,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.bg,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	full: { width: '100%' },
	h80: { height: 320, width: '100%' },
	wMax: { width: 'max-content' },
	nowrap: { whiteSpace: 'nowrap' },
	right: { textAlign: 'right' },
	tabular: { fontVariantNumeric: 'tabular-nums' },
	foreground: { color: colors.foreground },
})

function ReleaseRows() {
	return (
		<div {...stylex.attrs(s.rows)}>
			<For each={scrollbarsDocsReleases}>
				{(release) => <div {...stylex.attrs(s.row)}>{release}</div>}
			</For>
		</div>
	)
}

/** "The problem": native overflow beside the ScrollArea. */
export function ScrollbarsProblem() {
	return (
		<div {...stylex.attrs(s.problem)}>
			<div {...stylex.attrs(s.panel)}>
				<div
					data-native-scrollbar-demo
					{...stylex.attrs(s.box, s.h56w64, s.native)}
				>
					<ReleaseRows />
				</div>
				<span {...stylex.attrs(s.caption)}>
					<span aria-hidden="true">❌</span> {scrollbarsDocsCaptions.native}
				</span>
			</div>
			<div {...stylex.attrs(s.panel)}>
				<ScrollArea
					styles={[s.box, s.h56w64] as unknown as stylex.StyleXStyles}
				>
					<ScrollAreaViewport
						role="region"
						aria-label="Releases"
						fade="vertical"
					>
						<ScrollAreaContent>
							<ReleaseRows />
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<span {...stylex.attrs(s.caption)}>
					<span aria-hidden="true">✅</span> {scrollbarsDocsCaptions.fluid}
				</span>
			</div>
		</div>
	)
}

/** "The fade" */
export function ScrollbarsFade() {
	return (
		<ScrollArea styles={[s.box, s.h64w72] as unknown as stylex.StyleXStyles}>
			<ScrollAreaViewport role="region" aria-label="Releases" fade="vertical">
				<ScrollAreaContent>
					<ReleaseRows />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

/** "Examples", "Horizontal": the x fade (`fadeX`) on a horizontal scrollbar. */
export function ScrollbarsHorizontal() {
	return (
		<div style={{ width: `${scrollbarsDocsFrame.width}px` }}>
			<ScrollArea styles={s.full}>
				<ScrollAreaViewport role="region" aria-label="Months" fade="horizontal">
					<ScrollAreaContent>
						<div {...stylex.attrs(s.months)}>
							<For each={scrollbarsDocsMonths}>
								{(month) => <div {...stylex.attrs(s.month)}>{month}</div>}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="horizontal" />
			</ScrollArea>
		</div>
	)
}

/** "Examples", "Double overflow" */
export function ScrollbarsDoubleOverflow() {
	return (
		<div style={{ width: `${scrollbarsDocsFrame.width}px` }}>
			<ScrollArea styles={s.h80}>
				<ScrollAreaViewport role="region" aria-label="Metrics by city">
					<ScrollAreaContent>
						<Table styles={s.wMax}>
							<TableHeader>
								<TableRow>
									<TableHead styles={s.nowrap}>City</TableHead>
									<For each={scrollbarsDocsMonths}>
										{(month) => (
											<TableHead
												styles={
													[s.right, s.nowrap] as unknown as stylex.StyleXStyles
												}
											>
												{month}
											</TableHead>
										)}
									</For>
								</TableRow>
							</TableHeader>
							<TableBody>
								<For each={scrollbarsDocsCities}>
									{(city, r) => (
										<TableRow index={r()}>
											<TableCell
												styles={
													[
														s.foreground,
														s.nowrap,
													] as unknown as stylex.StyleXStyles
												}
											>
												{city}
											</TableCell>
											<For each={scrollbarsDocsMonths}>
												{(_, c) => (
													<TableCell
														styles={
															[
																s.right,
																s.tabular,
																s.nowrap,
															] as unknown as stylex.StyleXStyles
														}
													>
														{scrollbarsDocsMetric(r(), c())}
													</TableCell>
												)}
											</For>
										</TableRow>
									)}
								</For>
							</TableBody>
						</Table>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
				<ScrollAreaScrollbar orientation="horizontal" />
				<ScrollAreaCorner />
			</ScrollArea>
		</div>
	)
}
