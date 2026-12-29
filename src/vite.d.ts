import type { Visitor } from 'lightningcss'

export const layers: {
	readonly before: readonly ['reset']
	readonly prefix: 'stylex'
}
export const shadowHostVisitor: Visitor<Record<string, never>>
export function viteOptions(
	rootDir: string,
	options?: { shadowRoot?: boolean },
): {
	lightningcssOptions: {
		exclude: number
		visitor?: Visitor<Record<string, never>>
	}
	useCSSLayers: typeof layers
	unstable_moduleResolution: { type: 'commonJS'; rootDir: string }
}
