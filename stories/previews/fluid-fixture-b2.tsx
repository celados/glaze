import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show, untrack } from 'solid-js'

import type {
	IconComponent,
	IconComponentProps,
} from '../../src/primitives/icon'

import { FileThumbnail } from '../../src/components/file-thumbnail'
import { NavItem, NavMenu } from '../../src/components/nav-menu'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '../../src/components/table'
import {
	tableColumns,
	tableRows,
	navInitial,
	navItems,
	navWidth,
	sidebarIcons,
	tableWidth,
	thumbnailFiles,
	thumbnailRadius,
	thumbnailSizes,
	type SidebarIconName,
} from '../../verification/fluid/fixture-data-b2'
import { fluidFixtureStyles as s } from '../../verification/fluid/fixture.stylex'

// Phase 2 shard B2 cases of the fluid fixture (file thumbnail, table, nav
// menu), kept apart from fluid-fixture.tsx so shards do not edit the
// same file. `FluidStage` dispatches here by case id.

export type FluidCaseB2 =
	| 'fluid-file-thumbnail'
	| 'fluid-table'
	| 'fluid-nav-menu'

function ThumbnailCase(props: { mode: string }) {
	// The scenario is fixed by the URL: read once.
	const mode = untrack(() => props.mode)
	const files = thumbnailFiles()
	const radius = mode === 'radius' ? thumbnailRadius : undefined
	// Glaze-only modes (the reference stubs pdf.js): one PDF, one corrupt PDF.
	return (
		<Show
			when={mode !== 'pdf' && mode !== 'bad-pdf'}
			fallback={
				<FileThumbnail
					file={mode === 'pdf' ? files.pdf : files.badPdf}
					size={96}
				/>
			}
		>
			<div {...stylex.props(s.column)}>
				<For each={['image', 'text'] as const}>
					{(kind) => (
						<div data-row={kind} {...stylex.props(s.row)}>
							<For each={thumbnailSizes}>
								{(size) => (
									<FileThumbnail
										file={files[kind]}
										size={size}
										radius={radius}
									/>
								)}
							</For>
						</div>
					)}
				</For>
			</div>
		</Show>
	)
}

function TableCase(props: { mode: string }) {
	// Glaze-only `mode=pin`: the `size` prop pins the rows to the compact step.
	const mode = untrack(() => props.mode)
	return (
		<div style={{ width: `${tableWidth}px` }}>
			<Table size={mode === 'pin' ? 'compact' : undefined}>
				<TableHeader>
					<TableRow>
						<For each={tableColumns}>
							{(column) => <TableHead>{column}</TableHead>}
						</For>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For each={tableRows}>
						{(row, index) => (
							<TableRow index={index()}>
								<For each={row}>{(cell) => <TableCell>{cell}</TableCell>}</For>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
		</div>
	)
}

const sidebarGlyph =
	(name: SidebarIconName): IconComponent =>
	(props: IconComponentProps) => (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={props.size ?? 16}
			height={props.size ?? 16}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={props.strokeWidth ?? 2}
			stroke-linecap="round"
			stroke-linejoin="round"
			class={props.class}
			style={props.style}
			aria-hidden="true"
		>
			<For each={sidebarIcons[name]}>
				{(shape) =>
					shape.tag === 'path' ? (
						<path d={shape.d} />
					) : (
						<circle cx={shape.cx} cy={shape.cy} r={shape.r} />
					)
				}
			</For>
		</svg>
	)
const glyphs = Object.fromEntries(
	(Object.keys(sidebarIcons) as SidebarIconName[]).map((name) => [
		name,
		sidebarGlyph(name),
	]),
) as Record<SidebarIconName, IconComponent>

function NavMenuCase() {
	const [slug, setSlug] = createSignal<string>(navInitial)
	return (
		<div style={{ width: `${navWidth}px` }}>
			<NavMenu activeSlug={slug()} aria-label="Primary">
				<For each={navItems}>
					{(item, index) => (
						<NavItem
							index={index()}
							href={item.href}
							label={item.label}
							rel="external"
							icon={glyphs[item.icon]}
							isNew={'isNew' in item ? item.isNew : undefined}
							isUpdated={'isUpdated' in item ? item.isUpdated : undefined}
							onClick={(event: MouseEvent) => {
								event.preventDefault()
								setSlug(item.href)
							}}
						/>
					)}
				</For>
			</NavMenu>
		</div>
	)
}

export const fluidCasesB2: Record<
	FluidCaseB2,
	(props: { mode: string }) => import('@solidjs/web').JSX.Element
> = {
	'fluid-file-thumbnail': (props) => <ThumbnailCase mode={props.mode} />,
	'fluid-table': (props) => <TableCase mode={props.mode} />,
	'fluid-nav-menu': () => <NavMenuCase />,
}
