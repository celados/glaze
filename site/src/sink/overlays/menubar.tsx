// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §14 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a menu bar with submenus, checkbox and radio items over a code view.
import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from '@celados/glaze/menu'
import { Menubar } from '@celados/glaze/menubar'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

const codeLines = [
	'export async function GET(req: Request, { params }: Ctx) {',
	'  const project = await db.project.findUnique({ where: { slug: params.slug } })',
	'  if (!project) return notFound()',
	'  return Response.json(project, { headers: cache("5m") })',
]

const minimapWidths = [86, 100, 44, 78, 30, 62, 92, 50]

const menubarResults: Record<string, string> = {
	'new-file': 'New file',
	save: 'Saved route.ts',
	'recent-routes': 'Opened api/projects.ts',
	'recent-app': 'Opened web/layout.tsx',
	'recent-tf': 'Opened infra/main.tf',
	undo: 'Undid change',
	redo: 'Redid change',
	find: 'Searching project',
	staging: 'Shipping to staging',
	release: 'Releasing to everyone',
	revert: 'Reverted to 1.8.3',
}

const recent = [
	{ value: 'recent-routes', label: 'api/projects.ts' },
	{ value: 'recent-app', label: 'web/layout.tsx' },
	{ value: 'recent-tf', label: 'infra/main.tf' },
]

const s = stylex.create({
	ide: {
		width: '100%',
		maxWidth: 560,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}, 0 12px 28px -18px ${colors.scrim}`,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 46,
		paddingInline: 14,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	wordmark: {
		marginInlineEnd: 6,
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.02em',
	},
	status: {
		minWidth: 0,
		marginInlineStart: 'auto',
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	mono: { fontFamily: font.mono, fontSize: typography.fontSize3 },
	code: { display: 'flex', paddingBlock: 10 },
	lines: {
		flex: 1,
		minWidth: 0,
		margin: 0,
		paddingBlock: 0,
		paddingInline: 14,
		listStyle: 'none',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.7,
		color: colors.mutedForeground,
		transitionProperty: 'line-height',
		transitionDuration: motion.moderateDuration,
		transitionTimingFunction: 'ease-out',
	},
	compact: { lineHeight: 1.4 },
	line: { display: 'flex', gap: 14, whiteSpace: 'pre' },
	wrap: { whiteSpace: 'pre-wrap' },
	number: {
		flex: 'none',
		width: 12,
		textAlign: 'end',
		// Muted ink as is: fainter, the gutter drops under 3:1.
		color: colors.mutedForeground,
		userSelect: 'none',
	},
	text: {
		minWidth: 0,
		overflow: 'hidden',
		font: 'inherit',
		textOverflow: 'ellipsis',
		color: colors.cardForeground,
	},
	minimap: {
		display: 'flex',
		flex: 'none',
		flexDirection: 'column',
		gap: 5,
		width: 56,
		marginInlineEnd: 12,
		paddingBlock: 4,
		paddingInlineStart: 10,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: colors.border,
	},
	bar3: {
		height: 3,
		borderRadius: 2,
		backgroundColor: `color-mix(in oklab, ${colors.cardForeground} 16%, transparent)`,
	},
})

/** Arrow across the menus; the View menu toggles the code view. */
export default function Editor() {
	const [minimap, setMinimap] = createSignal(true)
	const [wrap, setWrap] = createSignal(false)
	const [numbers, setNumbers] = createSignal(true)
	const [density, setDensity] = createSignal('comfortable')
	const [last, setLast] = createSignal('route.ts')
	const onAction = (value: string) => setLast(menubarResults[value] ?? value)

	return (
		<div {...stylex.props(s.ide)}>
			<div {...stylex.props(s.bar)}>
				<span {...stylex.props(s.wordmark)}>relay</span>
				<Menubar aria-label="Editor">
					<Menu onAction={onAction}>
						<MenuTrigger>File</MenuTrigger>
						<MenuContent collisionPadding={12}>
							<MenuItem value="new-file" label="New file" shortcut="mod+n" />
							<MenuSub>
								<MenuSubTrigger label="Open recent" />
								<MenuSubContent collisionPadding={12}>
									<For each={recent}>
										{(file) => (
											<MenuItem
												value={file.value}
												label={file.label}
												styles={s.mono}
											/>
										)}
									</For>
								</MenuSubContent>
							</MenuSub>
							<MenuSeparator />
							<MenuItem value="save" label="Save" shortcut="mod+s" />
						</MenuContent>
					</Menu>
					<Menu onAction={onAction}>
						<MenuTrigger>Edit</MenuTrigger>
						<MenuContent collisionPadding={12}>
							<MenuItem value="undo" label="Undo" shortcut="mod+z" />
							<MenuItem value="redo" label="Redo" shortcut="mod+shift+z" />
							<MenuSeparator />
							<MenuItem
								value="find"
								label="Find in project"
								shortcut="mod+shift+f"
							/>
						</MenuContent>
					</Menu>
					<Menu>
						<MenuTrigger>View</MenuTrigger>
						<MenuContent collisionPadding={12}>
							<MenuCheckboxItem
								value="minimap"
								label="Minimap"
								checked={minimap()}
								onCheckedChange={setMinimap}
							/>
							<MenuCheckboxItem
								value="wrap"
								label="Word wrap"
								checked={wrap()}
								onCheckedChange={setWrap}
							/>
							<MenuCheckboxItem
								value="numbers"
								label="Line numbers"
								checked={numbers()}
								onCheckedChange={setNumbers}
							/>
							<MenuSeparator />
							<MenuGroup>
								<MenuGroupLabel>Density</MenuGroupLabel>
								<MenuRadioGroup value={density()} onValueChange={setDensity}>
									<MenuRadioItem value="compact" label="Compact" />
									<MenuRadioItem value="comfortable" label="Comfortable" />
								</MenuRadioGroup>
							</MenuGroup>
						</MenuContent>
					</Menu>
					<Menu onAction={onAction}>
						<MenuTrigger>Deploy</MenuTrigger>
						<MenuContent collisionPadding={12}>
							<MenuItem value="staging" label="Ship to staging" />
							<MenuItem value="release" label="Release to everyone" />
							<MenuSeparator />
							<MenuItem value="revert" label="Revert last release…" />
						</MenuContent>
					</Menu>
				</Menubar>
				<output {...stylex.props(s.status)}>{last()}</output>
			</div>
			<div
				{...stylex.props(s.code)}
				data-density={density()}
				data-wrap={wrap() ? '' : undefined}
			>
				<ol {...stylex.props(s.lines, density() === 'compact' && s.compact)}>
					<For each={codeLines}>
						{(line, index) => (
							<li {...stylex.props(s.line, wrap() && s.wrap)}>
								<Show when={numbers()}>
									<span aria-hidden="true" {...stylex.props(s.number)}>
										{index() + 1}
									</span>
								</Show>
								<code {...stylex.props(s.text)}>{line}</code>
							</li>
						)}
					</For>
				</ol>
				<Show when={minimap()}>
					<div aria-hidden="true" {...stylex.props(s.minimap)}>
						<For each={minimapWidths}>
							{(width) => (
								<span
									{...stylex.props(s.bar3)}
									style={{ width: `${width}%` }}
								/>
							)}
						</For>
					</div>
				</Show>
			</div>
		</div>
	)
}
