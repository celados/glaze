import { inputMessageStyle } from '@celados/glaze/stylex/input-message'
import * as stylex from '@stylexjs/stylex'
import { createInputController, Textarea } from '@ui-sdk/solid/textarea'
import { createSignal } from 'solid-js'

import { IconArrowUp } from '../../src/components/icons'
import { InputMessage } from '../../src/components/input-message'
import { size } from '../../src/styles/tokens.stylex'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// "Composed from the layers": a composer built the way an app builds its own,
// from the public layers only: UI SDK's Textarea (`primitives/textarea`, with
// autoResize and Enter to send) and the look (`stylex/input-message`). The
// pre-bound InputMessage sits beside it; tests/storybook/input-message.spec.ts
// checks that both send alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

function ComposedComposer(props: { onSend: (text: string) => void }) {
	const m = inputMessageStyle({ clickable: true })
	const message = createInputController()
	const [value, setValue] = createSignal('')
	const send = () => {
		const text = value().trim()
		if (!text) return
		props.onSend(text)
		message.clear()
	}
	return (
		<div {...m.root()}>
			<div {...m.field()}>
				<Textarea
					{...m.textarea()}
					controller={message}
					aria-label="Message"
					placeholder="Ask me anything…"
					rows={1}
					autoResize
					submitShortcut="enter"
					onSubmit={send}
					onValueChange={(next) => setValue(next)}
				/>
			</div>
			<div {...m.footer()}>
				<div {...m.slot()} />
				<div {...m.slotEnd()}>
					<button
						type="button"
						aria-label="Send"
						disabled={!value().trim()}
						onClick={send}
						{...m.send()}
					>
						<span {...m.sendCell()} aria-hidden="true">
							<span {...m.sendGlyph()} data-shown="">
								<IconArrowUp {...m.sendIcon()} />
							</span>
						</span>
					</button>
				</div>
			</div>
		</div>
	)
}

export function InputMessageComposed() {
	const [composed, setComposed] = createSignal('none')
	const [bound, setBound] = createSignal('none')
	return (
		<DemoColumn width={576}>
			<div {...stylex.props(s.column)}>
				<div data-testid="composed">
					<ComposedComposer onSend={setComposed} />
				</div>
				<Readout name="composed">{composed()}</Readout>
				<div data-testid="bound">
					<InputMessage onSend={(message) => setBound(message.text)} />
				</div>
				<Readout name="bound">{bound()}</Readout>
			</div>
		</DemoColumn>
	)
}
