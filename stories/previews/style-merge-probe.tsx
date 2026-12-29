import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { Switch } from '../../src/components/switch'
import { button } from '../../src/stylex/button'

// Inline values a CSS text parser gets wrong: `;` inside a quoted data URL,
// inside an unquoted `url(...)`, and inside a quoted font name. Each reaches a
// part as a dynamic StyleX value, which StyleX writes as an inline custom
// property (tests/storybook/style-merge.spec.ts).
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>'
export const styleMergeValues = {
	quoted: `url("data:image/svg+xml;base64,${btoa(svg)}")`,
	parens:
		'url(data:image/svg+xml;utf8,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E)',
	font: (name: string) => `"${name};colon", serif`,
}

const paint = stylex.create({
	surface: (image: string, font: string, width: string) => ({
		backgroundImage: image,
		fontFamily: font,
		columnGap: width,
	}),
})

/**
 * Two Switches given `style` as CSS text beside a dynamic recipe, and one given
 * an object: the text form is what the style merge warns about, once, in
 * development only (tests/storybook/style-merge-text.spec.ts).
 */
export function StyleMergeTextProbe() {
	const recipe = () =>
		paint.surface(
			styleMergeValues.quoted,
			styleMergeValues.font('semi'),
			'50px',
		)
	return (
		<div style={{ display: 'grid', gap: '16px' }}>
			<Switch
				aria-label="Text style"
				styles={recipe()}
				style="--probe-user: text"
			/>
			<Switch
				aria-label="Text style again"
				styles={recipe()}
				style="--probe-user: again"
			/>
			<Switch
				aria-label="Object style"
				styles={recipe()}
				style={{ '--probe-user': 'object' }}
			/>
		</div>
	)
}

/**
 * Switch, Popover and ScrollArea with a dynamic StyleX recipe whose values a
 * CSS text parser would truncate, beside the app's `style` as an object or a
 * function of state. "Repaint" changes the values in place; "Function style"
 * (in the panel) swaps the popover's `style` between its two forms.
 */
export function StyleMergeProbe() {
	const [round, setRound] = createSignal(0)
	const [form, setForm] = createSignal<'object' | 'function'>('object')
	const recipe = () =>
		paint.surface(
			`${styleMergeValues.quoted}, ${styleMergeValues.parens}`,
			styleMergeValues.font(round() ? 'other' : 'semi'),
			round() ? '60px' : '50px',
		)
	return (
		<div style={{ display: 'grid', gap: '16px', width: '480px' }}>
			<div style={{ display: 'flex', gap: '8px' }}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setRound((n) => n + 1)}
				>
					Repaint
				</button>
			</div>
			<Switch
				aria-label="Object style"
				styles={recipe()}
				style={{ '--probe-user': 'object' }}
			/>
			<Switch
				aria-label="Function style"
				styles={recipe()}
				style={(state) => ({
					'--probe-user': state.checked ? 'on' : 'off',
				})}
			/>
			<ScrollArea styles={recipe()}>
				<ScrollAreaViewport
					role="region"
					aria-label="Painted area"
					styles={recipe()}
				>
					<ScrollAreaContent styles={recipe()}>
						<p>Scrolling content</p>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Popover defaultOpen>
				<PopoverTrigger
					render={(trigger) => (
						<button {...trigger} {...button({ variant: 'secondary' })}>
							Painted popover
						</button>
					)}
				/>
				<PopoverContent
					styles={recipe()}
					style={
						form() === 'object'
							? { '--probe-user': 'object' }
							: (state) => ({ '--probe-user': state.open ? 'open' : 'closed' })
					}
				>
					<PopoverTitle>Painted</PopoverTitle>
					{/* Inside the panel: a press outside would close it. */}
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() => setRound((n) => n + 1)}
					>
						Repaint
					</button>
					<button
						type="button"
						{...button({ variant: 'secondary' })}
						onClick={() =>
							setForm((value) => (value === 'object' ? 'function' : 'object'))
						}
					>
						Function style
					</button>
				</PopoverContent>
			</Popover>
		</div>
	)
}
