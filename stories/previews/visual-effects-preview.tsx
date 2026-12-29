import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { BorderBeam } from '../../patterns/effects/border-beam'
import {
	ImageReveal,
	type ImageRevealPreset,
} from '../../patterns/effects/image-reveal'
import { ThinkingOrb, type OrbState } from '../../patterns/effects/thinking-orb'
import {
	Select,
	SelectContent,
	SelectTrigger,
} from '../../src/components/select'
import { button } from '../../src/stylex/button'
import { previewFlag } from './preview-story'
import { visualEffectsPreviewStyles as s } from './visual-effects-preview.stylex'
const states: OrbState[] = [
	'working',
	'searching',
	'solving',
	'listening',
	'connecting',
	'weaving',
	'composing',
	'breathing',
	'shaping',
]
// Local artwork keeps reveal timing and canvas readback independent of remote image services.
const artwork =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="680" height="680"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#dfd5c4"/><stop offset="1" stop-color="#9aaea3"/></linearGradient></defs><rect width="680" height="680" fill="url(#a)"/><circle cx="485" cy="190" r="85" fill="#eee9dc"/><path d="M0 580L230 230 420 510 530 340 680 560V680H0" fill="#566d65"/><path d="M0 625L270 445 460 590 680 470V680H0" fill="#293f39"/></svg>',
	)
const PRESETS: { value: ImageRevealPreset; label: string }[] = [
	{ value: 'organic', label: 'Organic' },
	{ value: 'mechanic', label: 'Mechanic' },
	{ value: 'sweep', label: 'Sweep' },
]
export function OrbPreview() {
	const [paused, setPaused] = createSignal(false)
	const [size, setSize] = createSignal<20 | 64>(64)
	return (
		<div {...stylex.props(s.stack)}>
			<div {...stylex.props(s.grid)}>
				<For each={states}>
					{(state) => (
						<div {...stylex.props(s.orb)}>
							<ThinkingOrb state={state} size={size()} paused={paused()} />
							<span>{state}</span>
						</div>
					)}
				</For>
			</div>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					onClick={() => setPaused(!paused())}
					{...button({ variant: 'secondary' })}
				>
					{paused() ? 'Resume' : 'Pause'}
				</button>
				<button
					type="button"
					onClick={() => setSize(size() === 64 ? 20 : 64)}
					{...button({ variant: 'secondary' })}
				>
					Toggle size
				</button>
			</div>
		</div>
	)
}
export function ImagePreview() {
	const [src, setSrc] = createSignal<string | undefined>()
	const [preset, setPreset] = createSignal<ImageRevealPreset>('organic')
	const [mounted, setMounted] = createSignal(true)
	const controls = previewFlag('controls')
	return (
		<div data-testid="image-reveal-preview" {...stylex.props(s.stack)}>
			<div {...stylex.props(s.row)}>
				<ThinkingOrb
					state={src() ? 'shaping' : 'composing'}
					size={20}
					decorative
				/>
				<span {...stylex.props(s.title)}>Generation Preview</span>
			</div>
			<div {...stylex.props(s.image)}>
				<BorderBeam active={!src()}>
					<Show when={mounted()}>
						<ImageReveal
							src={src()}
							preset={preset()}
							alt="Layered green mountains beneath a pale sun"
						/>
					</Show>
				</BorderBeam>
			</div>
			<div {...stylex.props(s.row)}>
				<Select
					items={PRESETS}
					value={preset()}
					onValueChange={(next) => next && setPreset(next)}
				>
					<SelectTrigger aria-label="Image effect" />
					<SelectContent />
				</Select>
				<button
					type="button"
					onClick={() => setSrc(src() ? undefined : artwork)}
					{...button()}
				>
					{src() ? 'Regenerate' : 'Reveal image'}
				</button>
			</div>
			<Show when={controls}>
				<div {...stylex.props(s.row)}>
					<button
						type="button"
						onClick={() => setSrc('/missing-image.png')}
						{...button()}
					>
						Broken image
					</button>
					<button
						type="button"
						onClick={() => setSrc('/slow-image.svg')}
						{...button()}
					>
						Slow image
					</button>
					<button type="button" onClick={() => setSrc(artwork)} {...button()}>
						Ready image
					</button>
					<button
						type="button"
						onClick={() => setMounted(!mounted())}
						{...button()}
					>
						Toggle mount
					</button>
				</div>
			</Show>
			<span {...stylex.props(s.note)}>
				Three image treatments, one calm surface. Reveal when the result is
				ready.
			</span>
		</div>
	)
}
