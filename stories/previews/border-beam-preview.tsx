import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import { BorderBeam } from '../../patterns/effects/border-beam'
import { IconArrowUp, IconSearch, IconSquare } from '../../src/components/icons'
import { button } from '../../src/stylex/button'
import { beamPreviewStyles as s } from './border-beam-preview.stylex'
import { previewFlag } from './preview-story'

export function BeamPreview() {
	const [prompt, setPrompt] = createSignal('')
	const [working, setWorking] = createSignal(true)
	const [paused, setPaused] = createSignal(false)
	const [mounted, setMounted] = createSignal(true)
	const controls = previewFlag('controls')
	return (
		<div {...stylex.props(s.layout)}>
			<Show when={mounted()}>
				<div {...stylex.props(s.hero)}>
					<BorderBeam active={working()} paused={paused()}>
						<form
							{...stylex.props(s.composer)}
							onSubmit={(event) => {
								event.preventDefault()
								setWorking(true)
								setPrompt('')
							}}
						>
							<span {...stylex.props(s.mention)}>@</span>
							<textarea
								aria-label="Prompt"
								placeholder="Build anything…"
								value={prompt()}
								onInput={(event) => setPrompt(event.currentTarget.value)}
								{...stylex.props(s.textarea)}
							/>
							<div {...stylex.props(s.toolbar)}>
								<select aria-label="Mode" {...stylex.props(s.select)}>
									<option>Agent</option>
									<option>Ask</option>
								</select>
								<select aria-label="Model" {...stylex.props(s.select)}>
									<option>Auto</option>
									<option>Fast</option>
									<option>Reasoning</option>
								</select>
								<button
									type="submit"
									aria-label="Send prompt"
									disabled={!prompt().trim()}
									{...stylex.props(s.send)}
								>
									<IconArrowUp size={16} />
								</button>
							</div>
						</form>
					</BorderBeam>
				</div>
				<div {...stylex.props(s.examples)}>
					<BorderBeam
						variant="compact"
						active={working()}
						paused={paused()}
						radius={999}
					>
						<button
							aria-label={working() ? 'Stop generation' : 'Start generation'}
							onClick={() => setWorking(!working())}
							{...stylex.props(s.stop)}
						>
							<IconSquare size={14} fill="currentColor" />
						</button>
					</BorderBeam>
					<div {...stylex.props(s.searchWidth)}>
						<BorderBeam variant="line" paused={paused()} radius={999}>
							<label {...stylex.props(s.search)}>
								<IconSearch size={18} />
								<input
									aria-label="Search"
									placeholder="Search"
									{...stylex.props(s.input)}
								/>
							</label>
						</BorderBeam>
					</div>
				</div>
				<Show when={controls}>
					<BorderBeam
						variant="pulse-inner"
						paused={paused()}
						active={working()}
					>
						<div {...stylex.props(s.pulse)}>Inner glow</div>
					</BorderBeam>
					<BorderBeam
						variant="pulse-outside"
						paused={paused()}
						active={working()}
					>
						<div {...stylex.props(s.pulse)}>Outer glow</div>
					</BorderBeam>
				</Show>
			</Show>
			<Show when={controls}>
				<div {...stylex.props(s.examples)}>
					<button
						type="button"
						onClick={() => setPaused(!paused())}
						{...button()}
					>
						{paused() ? 'Resume' : 'Pause'}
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
		</div>
	)
}
