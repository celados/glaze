import { IconPencil } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import {
	brand,
	colors,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createInlineEdit } from '@ui-sdk/core'
import {
	createEffect,
	createSignal,
	createUniqueId,
	For,
	onSettled,
	Show,
} from 'solid-js'

import { Cover, text } from './shared'

type RenameState = { editing: string | null; names: Record<string, string> }
type InlineEditContext = Parameters<typeof createInlineEdit<RenameState>>[0]
type InlineEdit = ReturnType<typeof createInlineEdit<RenameState>>

/**
 * The two calls createInlineEdit makes, get and set, on a plain object, and a
 * subscription so the shell can mirror it. A Solid signal cannot stand in:
 * createInlineEdit reads back what it just wrote, before Solid's flush.
 */
function createSmallStore<State extends object>(initial: State) {
	let state = initial
	const listeners = new Set<() => void>()
	return {
		get: () => state,
		set(patch: Partial<State>) {
			state = { ...state, ...patch }
			for (const listener of listeners) listener()
		},
		subscribe(listener: () => void) {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
	}
}

const playlistRows = [
	{ id: 'morning', count: 24, hue: 50 },
	{ id: 'commute', count: 61, hue: 190 },
	{ id: 'rainy', count: 18, hue: 230 },
	{ id: 'kitchen', count: 33, hue: 10 },
]

const s = stylex.create({
	rename: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		margin: 0,
		paddingBlock: 2,
		paddingInline: 8,
		listStyle: 'none',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow3,
	},
	row: {
		display: 'grid',
		gridTemplateColumns: '30px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 8,
		height: 42,
		borderTopWidth: { default: 0, ':not(:first-child)': 1 },
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	name: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		minWidth: 0,
		height: 32,
		paddingInline: 8,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': colors.hover,
			},
		},
		color: colors.cardForeground,
		fontFamily: 'inherit',
		fontSize: typography.fontSize4,
		textAlign: 'start',
		cursor: 'text',
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: -2,
	},
	field: { height: 32, minWidth: 0 },
	pen: {
		opacity: {
			default: 1,
			'@media (hover: hover) and (pointer: fine)': {
				default: 0,
				':is(li:hover *)': 1,
			},
		},
	},
	hint: { margin: 0, paddingInline: 4 },
})

function RenameInput(props: { edit: InlineEdit; name: string }) {
	let el: HTMLInputElement | undefined
	onSettled(() => {
		if (!el) return
		const unbind = props.edit.bindInput(el)
		return () => unbind()
	})
	return (
		<input
			ref={(node: HTMLInputElement) => {
				el = node
			}}
			aria-label={`Rename ${props.name}`}
			onKeyDown={(event) => props.edit.inputKeydown(event)}
			onBlur={(event) => props.edit.end('focus-out', event)}
			{...input({ size: 'compact' }, s.field)}
		/>
	)
}

/** Enter saves, Escape puts it back. */
export default function RenamePlaylists() {
	const store = createSmallStore<RenameState>({
		editing: null,
		names: {
			morning: 'Morning pages',
			commute: 'Commute (long)',
			rainy: 'Rainy Sunday',
			kitchen: 'Kitchen dancing',
		},
	})
	const [state, setState] = createSignal(store.get())
	onSettled(() => {
		const unsubscribe = store.subscribe(() => setState(store.get()))
		return () => unsubscribe()
	})
	// createInlineEdit only calls store.get and store.set, so a small store
	// stands in for a primitive's.
	const edit = createInlineEdit({ store } as unknown as InlineEditContext, {
		key: 'editing',
		value: (id) => store.get().names[id],
		commit: (id, value) => {
			const name = value.trim()
			if (!name) return false
			store.set({ names: { ...store.get().names, [id]: name } })
			return true
		},
	})
	const hint = createUniqueId()
	let list: HTMLUListElement | undefined
	let lastEdited: string | null = null

	// The button that started editing unmounts while the input shows, so put
	// focus back on its replacement.
	createEffect(
		() => state().editing,
		(editing) => {
			if (editing) {
				lastEdited = editing
				return
			}
			const id = lastEdited
			lastEdited = null
			const active = document.activeElement
			if (id && (!active || active === document.body))
				list
					?.querySelector<HTMLButtonElement>(`[data-row="${id}"] [data-name]`)
					?.focus()
		},
	)

	return (
		<div {...stylex.attrs(s.rename)}>
			<ul
				ref={(el: HTMLUListElement) => {
					list = el
				}}
				{...stylex.attrs(s.list)}
			>
				<For each={playlistRows}>
					{(row) => {
						const name = () => state().names[row.id]
						return (
							<li
								data-row={row.id}
								data-editing={state().editing === row.id ? '' : undefined}
								{...stylex.attrs(s.row)}
							>
								<Cover hue={row.hue} size={30} />
								<Show
									when={state().editing === row.id}
									fallback={
										<button
											type="button"
											data-name=""
											aria-describedby={hint}
											onKeyDown={(event) => edit.keydown(event, row.id)}
											onDblClick={(event) => edit.dblclick(event, row.id)}
											{...stylex.attrs(s.name)}
										>
											<span {...stylex.attrs(text.ellipsis)}>{name()}</span>
											<span {...stylex.attrs(text.mono)}>{row.count}</span>
										</button>
									}
								>
									<RenameInput edit={edit} name={name()} />
								</Show>
								<button
									type="button"
									aria-label={`Rename ${name()}`}
									tabindex="-1"
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => edit.start(row.id)}
									{...button(
										{ variant: 'ghost', iconOnly: true, size: 'compact' },
										s.pen,
									)}
								>
									<IconPencil {...buttonStyle().icon()} />
								</button>
							</li>
						)
					}}
				</For>
			</ul>
			<p id={hint} {...stylex.attrs(text.sub, s.hint)}>
				Double-click, Enter or F2 to rename
			</p>
		</div>
	)
}
