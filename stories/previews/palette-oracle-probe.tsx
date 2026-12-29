import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { brandRoles } from '../../src/styles/brand-roles.stylex'
import { grayRoles } from '../../src/styles/gray-roles.stylex'
import {
	brands,
	grays,
	type BrandId,
	type GrayId,
} from '../../src/styles/theme-catalog'
import { brand, colors, surfaces } from '../../src/styles/tokens.stylex'
import { celadosGray, celadosScale } from '../foundations/celados-tokens.stylex'

// The palette oracle (docs/color-regions.md, plan step 1): every stock gray ×
// brand × mode, nested in another brand or gray, and the app-gray bundle,
// applied the way an app applies them,
// with one probe per `colors`, `brand` and `surfaces` variable reading it
// through the CSS property a component sets (a color through
// `background-color`, `scheme` through `color-scheme`, the `overlay` triplet
// through `rgb()`). tests/storybook/palette-oracle.spec.ts reads the computed
// values and compares them with the recorded baseline, so moving where the
// page values live cannot change what any component paints.

/** A role unset (`initial`) reads as this sentinel, through the var() fallback. */
export const unsetSentinel = 'rgb(1, 2, 3)'

type Group = Record<string, unknown>

/** The `var(--…)` reference of each variable of a group (runtime object). */
const vars = (group: Group) =>
	Object.entries(group).filter(
		(entry): entry is [string, string] =>
			typeof entry[1] === 'string' && entry[1].startsWith('var('),
	)

const withFallback = (ref: string) => `${ref.slice(0, -1)}, ${unsetSentinel})`

function probeStyle(key: string, ref: string) {
	if (key === 'scheme') return { 'color-scheme': ref }
	if (key === 'overlay') return { 'background-color': `rgb(${ref})` }
	return { 'background-color': withFallback(ref) }
}

/** The modes: system is read under both literal color-schemes. */
export const oracleModes = [
	['light', 'light'],
	['dark', 'dark'],
	['system-light', 'system'],
	['system-dark', 'system'],
] as const

const groups = [
	['colors', colors],
	['brand', brand],
	['surfaces', surfaces],
] as const

function Probes() {
	return groups.flatMap(([name, group]) =>
		vars(group as unknown as Group).map(([key, ref]) => (
			<i data-key={`${name}.${key}`} style={probeStyle(key, ref)} />
		)),
	)
}

const scheme = (mode: string) => (mode.endsWith('dark') ? 'dark' : 'light')

export function PaletteOracleProbe() {
	const grayIds = Object.keys(grays) as GrayId[]
	const brandIds = Object.keys(brands) as BrandId[]
	const appGray = {
		light: [...grayRoles.light, celadosGray],
		dark: [...grayRoles.dark, celadosGray],
		system: [...grayRoles.system, celadosGray],
	}
	return (
		<div data-palette-oracle data-brands={brandIds.length} hidden>
			<For each={oracleModes}>
				{([mode, bundle]) => [
					grayIds.flatMap((gray) =>
						brandIds.map((id) => (
							<div
								data-case={`${gray}/${id}/${mode}`}
								{...stylex.attrs(...grays[gray][bundle], ...brands[id][bundle])}
								style={{ 'color-scheme': scheme(mode) }}
							>
								<Probes />
							</div>
						)),
					),
					// Split placement: the gray on an outer element, the brand on an inner one.
					(['neutral', 'slate'] as const).map((gray) => (
						<div
							{...stylex.attrs(...grays[gray][bundle])}
							style={{ 'color-scheme': scheme(mode) }}
						>
							<For each={brandIds}>
								{(id) => (
									<div
										data-case={`${gray}/${id}/${mode}/split`}
										{...stylex.attrs(...brands[id][bundle])}
									>
										<Probes />
									</div>
								)}
							</For>
						</div>
					)),
					// Nesting: every brand applied alone inside another brand's
					// subtree, and every gray alone inside another gray's. Each must
					// resolve as it does at the root (FF's `brandDefault` included).
					<div
						{...stylex.attrs(
							...grays.neutral[bundle],
							...brands.orange[bundle],
						)}
						style={{ 'color-scheme': scheme(mode) }}
					>
						<For each={brandIds}>
							{(id) => (
								<div
									data-case={`neutral/${id}/${mode}/in-orange`}
									{...stylex.attrs(...brands[id][bundle])}
								>
									<Probes />
								</div>
							)}
						</For>
					</div>,
					<div
						{...stylex.attrs(...grays.mauve[bundle], ...brands.violet[bundle])}
						style={{ 'color-scheme': scheme(mode) }}
					>
						<For each={grayIds}>
							{(gray) => (
								<div
									data-case={`${gray}/violet/${mode}/in-mauve`}
									{...stylex.attrs(...grays[gray][bundle])}
								>
									<Probes />
								</div>
							)}
						</For>
					</div>,
					// An app's own neutrals and brand scale (grayRoles, brandRoles).
					<div
						data-case={`app/app/${mode}`}
						{...stylex.attrs(...appGray[bundle], celadosScale, brandRoles)}
						style={{ 'color-scheme': scheme(mode) }}
					>
						<Probes />
					</div>,
				]}
			</For>
		</div>
	)
}
