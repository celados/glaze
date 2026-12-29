import { IconLock, IconTrash } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

import { MorphingModal } from '~/patterns/effects/morphing-modal'
import { modalStyles as s } from '~/patterns/effects/morphing-modal/styles'

export default function MorphingModalBasic() {
	const [open, setOpen] = createSignal(false),
		[view, setView] = createSignal<'options' | 'remove'>('options')
	return (
		<MorphingModal
			placement="center"
			title="Wallet options"
			open={open()}
			onOpenChange={(next) => {
				if (next) setView('options')
				setOpen(next)
			}}
			trigger="Open wallet options"
		>
			<Show when={view()} keyed>
				{(current) => (
					<div data-view={current}>
						<Show
							when={current === 'options'}
							fallback={
								<>
									<h2 {...stylex.props(s.heading)}>Remove this wallet?</h2>
									<p {...stylex.props(s.description)}>
										You can add it again later with its recovery phrase.
									</p>
									<div {...stylex.props(s.actions)}>
										<button
											type="button"
											onClick={() => setView('options')}
											{...stylex.props(s.action)}
										>
											Cancel
										</button>
										<button
											type="button"
											onClick={() => setOpen(false)}
											{...stylex.props(s.action, s.destructive)}
										>
											Remove
										</button>
									</div>
								</>
							}
						>
							<div {...stylex.props(s.header)}>
								<span {...stylex.props(s.title)}>Options</span>
							</div>
							<div {...stylex.props(s.rows)}>
								<button type="button" {...stylex.props(s.row)}>
									<IconLock aria-hidden="true" {...stylex.props(s.icon)} />
									View Private Key
								</button>
								<button
									type="button"
									onClick={() => setView('remove')}
									{...stylex.props(s.row, s.destructive)}
								>
									<IconTrash aria-hidden="true" {...stylex.props(s.icon)} />
									Remove Wallet
								</button>
							</div>
						</Show>
					</div>
				)}
			</Show>
		</MorphingModal>
	)
}
