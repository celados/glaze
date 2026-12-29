// Ported from vercel-labs/ui apps/docs/app/sink/tiles/motion.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports (and icons in demo data) are Glaze's.
import {
	createChange,
	createRovingFocus,
	createTreeReorder,
	css,
	definePrimitive,
	type TreeReorderDraft,
	type TreeReorderRow,
} from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

export const OUTLINE: Record<string, string> = {
	navbar: 'Navbar',
	logo: 'Logo',
	search: 'Search field',
	footer: 'Footer',
	legal: 'Legal links',
}

const outline = definePrimitive({
	name: 'mo-outline',
	state: () => ({
		rows: [
			{ key: 'navbar', depth: 0 },
			{ key: 'logo', depth: 1 },
			{ key: 'search', depth: 1 },
			{ key: 'footer', depth: 0 },
			{ key: 'legal', depth: 1 },
		] as TreeReorderRow[],
		moving: null as TreeReorderDraft | null,
		focused: null as string | null,
	}),
	api: (context) => {
		const change = createChange(context)
		const tree = createTreeReorder(context, {
			key: 'rows',
			draft: 'moving',
			set: (value, details) => change('rows', value, details),
			indent: () => 18,
			maxDepth: () => 2,
			preview: true,
			createAutoScroll: false,
			label: (key) => OUTLINE[key],
		})
		const roving = createRovingFocus(context, { slot: 'row', key: 'focused' })
		return { tree, roving }
	},
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({ rows: api.tree.rows(state) }),
			attrs: () => ({ role: 'tree', 'aria-label': 'Page outline' }),
		}),
		row: slot<{ value: string }>({
			props: { value: 'string' },
			attrs: (state, part) => {
				const rows = part.api.tree.rows(state)
				const index = rows.findIndex((row) => row.key === part.key)
				const depth = rows[index]?.depth ?? 0
				const parent = rows[index + 1] && rows[index + 1].depth > depth
				return {
					role: 'treeitem',
					'aria-level': String(depth + 1),
					'aria-selected': String(part.api.tree.moving(state, part.key)),
					tabindex: part.api.roving.tabIndex(state, part),
					'data-flip': part.key,
					'data-parent': parent ? '' : undefined,
					'data-moving': part.api.tree.moving(state, part.key) ? '' : undefined,
					style: css({ '--depth': depth }),
				}
			},
			on: {
				keydown: (event, { el, api, key }) => {
					if (!api.tree.keydown(event, key) && el) {
						api.roving.keydown(event, el)
					}
				},
				pointerdown: (event, { api, key }) => api.tree.pointerdown(event, key),
			},
			bind: (el, part) => {
				const cleanups = [
					part.api.roving.bind(el, part),
					part.api.tree.bind(el, part.key),
				]
				return () => cleanups.forEach((cleanup) => cleanup())
			},
		}),
	}),
})

export const OutlineParts = createParts(outline, { root: 'div', row: 'div' })
