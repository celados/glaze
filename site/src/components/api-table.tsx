import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import type { ApiPart } from '../content/types'

import { sdkHref } from '../lib/links'
import { Prose } from './prose'

// FF's PropsTable (lib/docs/PropsTable.tsx): one table for every part, so the
// columns line up from part to part, each part under a heading row. Prop,
// Type, Default (dropped when nothing has one), Description; names and types
// in 12px mono, the rest 13/20; a horizontal scroll below 520px.
const rule = `color-mix(in oklab, ${colors.border} 40%, transparent)`
const s = stylex.create({
	content: { width: '100%' },
	table: {
		width: '100%',
		minWidth: 520,
		borderCollapse: 'collapse',
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	headRow: {
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	th: {
		paddingBlock: 8,
		paddingInline: 12,
		textAlign: 'start',
		fontWeight: 'inherit',
		fontVariationSettings: font.semibold,
	},
	first: { paddingInlineStart: 0 },
	typeHead: { minWidth: 128 },
	descHead: { minWidth: 256 },
	group: {
		paddingTop: 24,
		paddingBottom: 8,
		textAlign: 'start',
		fontWeight: 'inherit',
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		fontVariationSettings: font.semibold,
	},
	groupFirst: { paddingTop: 8 },
	groupName: { fontFamily: font.mono },
	row: {
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: rule,
	},
	td: {
		paddingBlock: 8,
		paddingInline: 12,
		verticalAlign: 'top',
		color: colors.mutedForeground,
	},
	mono: {
		fontFamily: font.mono,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		overflowWrap: 'anywhere',
	},
	// A name never breaks inside an identifier, but a combined row
	// ("open / defaultOpen / onOpenChange") wraps at its separators instead of
	// widening the table past the column.
	name: {
		color: colors.foreground,
		whiteSpace: 'normal',
		overflowWrap: 'normal',
	},
	// A default ('Alpha', 'Pick from screen') wraps between words, never
	// inside one.
	whole: { overflowWrap: 'normal' },
	note: { paddingBottom: 8 },
	sdk: { paddingTop: 8 },
})

/** A combined name wraps after its slashes, never before one. */
const keepSlash = (name: string) => name.replaceAll(' / ', '\u00a0/ ')

/** Where the rest of a part's props are documented. */
const sdkNote = (part: ApiPart) =>
	part.sdk &&
	`Every other prop is UI SDK's \`${part.name}\`, verbatim: [UI SDK reference](${sdkHref(part.sdk)}).`

/**
 * The API reference of a page: Glaze's own and re-defaulted props of each
 * part, then a link to UI SDK's page for the rest.
 */
export function ApiTable(props: { parts: ApiPart[] }) {
	const showDefault = () =>
		props.parts.some((part) => part.props.some((p) => p.default !== undefined))
	const columns = () => (showDefault() ? 4 : 3)
	const titled = () => props.parts.length > 1
	return (
		<ScrollArea>
			<ScrollAreaViewport>
				<ScrollAreaContent styles={s.content}>
					<table {...stylex.attrs(s.table)}>
						<thead>
							<tr {...stylex.attrs(s.headRow)}>
								<th {...stylex.attrs(s.th, s.first)}>Prop</th>
								<th {...stylex.attrs(s.th, s.typeHead)}>Type</th>
								<Show when={showDefault()}>
									<th {...stylex.attrs(s.th)}>Default</th>
								</Show>
								<th {...stylex.attrs(s.th, s.descHead)}>Description</th>
							</tr>
						</thead>
						<For each={props.parts}>
							{(part, index) => (
								<tbody>
									<Show when={titled()}>
										<tr>
											<th
												scope="rowgroup"
												colspan={columns()}
												{...stylex.attrs(
													s.group,
													s.first,
													index() === 0 && s.groupFirst,
												)}
											>
												<span {...stylex.attrs(s.groupName)}>{part.name}</span>
											</th>
										</tr>
									</Show>
									<Show when={part.description}>
										{(text) => (
											<tr>
												<td
													colspan={columns()}
													{...stylex.attrs(s.note, s.first)}
												>
													<Prose text={text()} tight />
												</td>
											</tr>
										)}
									</Show>
									<For each={part.props}>
										{(prop) => (
											<tr {...stylex.attrs(s.row)}>
												<td {...stylex.attrs(s.td, s.first, s.mono, s.name)}>
													{keepSlash(prop.name)}
												</td>
												<td {...stylex.attrs(s.td, s.mono)}>{prop.type}</td>
												<Show when={showDefault()}>
													<td {...stylex.attrs(s.td, s.mono, s.whole)}>
														{prop.default ?? '—'}
													</td>
												</Show>
												<td {...stylex.attrs(s.td)}>
													<Prose text={prop.description} tight />
												</td>
											</tr>
										)}
									</For>
									<Show when={sdkNote(part)}>
										{(text) => (
											<tr>
												<td
													colspan={columns()}
													{...stylex.attrs(s.sdk, s.first)}
												>
													<Prose text={text()} tight />
												</td>
											</tr>
										)}
									</Show>
								</tbody>
							)}
						</For>
					</table>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="horizontal" />
		</ScrollArea>
	)
}
