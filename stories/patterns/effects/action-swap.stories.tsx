import type { Meta } from 'storybook-solidjs-vite'

import { IconCheck, IconCopy, IconMoon, IconSun } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ActionSwapBlurButton } from '../../../patterns/effects/action-swap-blur'
import { ActionSwapCascadeButton } from '../../../patterns/effects/action-swap-cascade'
import { ActionSwapPreview } from '../../previews/action-swap-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Action Swap' } satisfies Meta

export default meta

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
})

/** Source text and icon swaps with staggered letters. */
export const Cascade = previewStory(() => (
	<ActionSwapPreview animation="cascade" />
))

/** Source text and icon swaps through a blur. */
export const Blur = previewStory(() => <ActionSwapPreview animation="blur" />)

/** Source text and icon swaps on rolling slots. */
export const Roll = previewStory(() => <ActionSwapPreview animation="roll" />)

// The single-animation buttons (patterns/effects/action-swap-blur and
// action-swap-cascade) an app copies when it needs only one swap; content from
// the site's examples (site/src/content/patterns/action-swap/examples).

/** `ActionSwapBlurButton`: text, icon-only and icon-and-text swaps through a blur. */
export const BlurButton = previewStory(
	() => {
		const [text, setText] = createSignal('idle')
		const [theme, setTheme] = createSignal('light')
		const [cta, setCta] = createSignal('idle')
		return (
			<div {...stylex.attrs(s.row)}>
				<ActionSwapBlurButton
					items={[
						{ id: 'idle', label: 'Copy' },
						{ id: 'done', label: 'Copied' },
					]}
					value={text()}
					onValueChange={setText}
					variant="secondary"
				/>
				<ActionSwapBlurButton
					items={[
						{
							id: 'light',
							label: 'Light',
							icon: () => <IconSun size={16} />,
							ariaLabel: 'Use light theme',
						},
						{
							id: 'dark',
							label: 'Dark',
							icon: () => <IconMoon size={16} />,
							ariaLabel: 'Use dark theme',
						},
					]}
					value={theme()}
					onValueChange={setTheme}
					variant="outline"
					size="icon"
					iconOnly
				/>
				<ActionSwapBlurButton
					items={[
						{
							id: 'idle',
							label: 'Copy link',
							icon: () => <IconCopy size={16} />,
							ariaLabel: 'Copy link',
						},
						{
							id: 'done',
							label: 'Copied',
							icon: () => <IconCheck size={16} />,
							ariaLabel: 'Copied',
						},
					]}
					value={cta()}
					onValueChange={setCta}
					variant="primary"
				/>
			</div>
		)
	},
	{ name: 'Blur button' },
)

/** `ActionSwapCascadeButton`: an icon-and-text swap with staggered letters. */
export const CascadeButton = previewStory(
	() => {
		const [value, setValue] = createSignal('idle')
		return (
			<ActionSwapCascadeButton
				items={[
					{
						id: 'idle',
						label: 'Copy link',
						icon: () => <IconCopy size={16} />,
						ariaLabel: 'Copy link',
					},
					{
						id: 'done',
						label: 'Copied!',
						icon: () => <IconCheck size={16} />,
						ariaLabel: 'Copied',
					},
				]}
				value={value()}
				onValueChange={setValue}
				variant="primary"
			/>
		)
	},
	{ name: 'Cascade button' },
)
