// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §12 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a context menu on file rows.
import {
	IconCopy,
	IconFile,
	IconFileCode,
	IconFolder,
	IconTrash,
} from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuContextTrigger,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuSeparator,
} from '@celados/glaze/menu'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button } from '@celados/glaze/stylex/button'
import { kbd } from '@celados/glaze/stylex/kbd'
import {
	brand,
	colors,
	font,
	shadows,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

const treeSeed = ['Dockerfile', 'deploy.yml', 'schema.prisma', 'README.md']

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: { width: '100%', maxWidth: 250 },
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		marginBlock: '0 8px',
		paddingInline: 4,
		fontFamily: font.mono,
		fontSize: 12.5,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	headIcon: { flex: 'none', width: 14, height: 14 },
	hint: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		marginInlineStart: 'auto',
		fontFamily: font.sans,
		fontSize: 12,
	},
	// The list scrolls in a ScrollArea, which draws the box.
	listFrame: {
		display: 'flex',
		flexDirection: 'column',
		maxHeight: 128,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	list: { margin: 0, padding: 4, listStyle: 'none' },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 30,
		paddingInline: 10,
		borderRadius: shape.item,
		backgroundColor: {
			default: null,
			':hover': { default: null, [canHover]: colors.hover },
			':is([data-open])': `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
		},
		fontFamily: font.mono,
		fontSize: 13,
		color: colors.cardForeground,
		cursor: 'context-menu',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	rowIcon: {
		flex: 'none',
		width: 14,
		height: 14,
		color: {
			default: colors.mutedForeground,
			':is([data-open] *)': brand.accent,
		},
	},
	reset: { width: '100%' },
	note: {
		display: 'block',
		marginTop: 8,
		paddingInline: 4,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontSize: 12.5,
		color: colors.mutedForeground,
	},
})

/** Right-click a row, or focus it and press Shift+F10, for its actions. */
export default function FileTree() {
	const [files, setFiles] = createSignal(treeSeed)
	const [note, setNote] = createSignal('Right-click a file')

	function act(value: string, file: string) {
		if (value === 'copy') setNote(`Copied infra/${file}`)
		if (value === 'open') setNote(`Opened ${file}`)
		if (value === 'duplicate') {
			const dot = file.lastIndexOf('.')
			const copy =
				dot > 0
					? `${file.slice(0, dot)}-copy${file.slice(dot)}`
					: `${file}-copy`
			setFiles((list) =>
				list.includes(copy)
					? list
					: list.flatMap((f) => (f === file ? [f, copy] : [f])),
			)
			setNote(`Duplicated ${file}`)
		}
		if (value === 'trash') {
			setFiles((list) => list.filter((f) => f !== file))
			setNote(`Moved ${file} to trash`)
		}
	}

	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.head)}>
				<IconFolder aria-hidden="true" {...stylex.props(s.headIcon)} />
				infra
				<span {...stylex.props(s.hint)}>
					or focus and <kbd {...kbd()}>⇧F10</kbd>
				</span>
			</p>
			<Menu>
				<ScrollArea styles={s.listFrame}>
					<ScrollAreaViewport styles={s.fill}>
						<ScrollAreaContent>
							<ul {...stylex.props(s.list)}>
								<For each={files()}>
									{(file) => (
										<li>
											<MenuContextTrigger
												payload={file}
												tabindex={0}
												{...stylex.props(s.row)}
											>
												<IconFileCode
													aria-hidden="true"
													{...stylex.props(s.rowIcon)}
												/>
												{file}
											</MenuContextTrigger>
										</li>
									)}
								</For>
								<Show when={files().length === 0}>
									<li>
										<button
											type="button"
											onClick={() => setFiles(treeSeed)}
											{...button({ variant: 'secondary' }, s.reset)}
										>
											Restore files
										</button>
									</li>
								</Show>
							</ul>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<MenuContent>
					{(state) => {
						const file = () => String(state.payload ?? '')
						return (
							<MenuGroup>
								<MenuGroupLabel>{file()}</MenuGroupLabel>
								<MenuItem
									label="Open"
									icon={IconFile}
									onSelect={() => act('open', file())}
								/>
								<MenuItem
									label="Copy path"
									icon={IconCopy}
									onSelect={() => act('copy', file())}
								/>
								<MenuItem
									label="Duplicate"
									icon={IconFileCode}
									onSelect={() => act('duplicate', file())}
								/>
								<MenuSeparator />
								<MenuItem
									label="Move to trash"
									icon={IconTrash}
									destructive
									onSelect={() => act('trash', file())}
								/>
							</MenuGroup>
						)
					}}
				</MenuContent>
			</Menu>
			<output {...stylex.props(s.note)}>{note()}</output>
		</div>
	)
}
