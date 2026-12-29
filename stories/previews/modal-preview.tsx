import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { MorphingModal } from '../../patterns/effects/morphing-modal'
import { modalStyles as s } from '../../patterns/effects/morphing-modal/styles'
import {
	IconBan,
	IconLock,
	IconScanFace,
	IconScrollText,
	IconShieldCheck,
	IconTrash,
} from '../../src/components/icons'
export function MorphingModalPreview(props: {
	placement: 'bottom' | 'center'
	portal?: HTMLElement
}) {
	const [open, setOpen] = createSignal(false)
	const [view, setView] = createSignal('options')
	const back = () => setView('options')
	const close = () => setOpen(false)
	return (
		<div {...stylex.props(s.preview)}>
			<MorphingModal
				placement={props.placement}
				container={props.portal}
				open={open()}
				onOpenChange={(value) => {
					if (value) back()
					setOpen(value)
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
										<div {...stylex.props(s.subheader)}>
											<Show
												when={current === 'private-key'}
												fallback={
													<IconScrollText
														aria-hidden="true"
														{...stylex.props(s.icon, s.bigIcon)}
													/>
												}
											>
												<IconLock
													aria-hidden="true"
													{...stylex.props(s.icon, s.bigIcon)}
												/>
											</Show>
											<button
												aria-label="Back"
												onClick={back}
												{...stylex.props(s.close)}
											>
												✕
											</button>
										</div>
										<h2 {...stylex.props(s.heading)}>
											{current === 'private-key'
												? 'Private Key'
												: 'Recovery Phrase'}
										</h2>
										<p {...stylex.props(s.description)}>
											{current === 'private-key'
												? 'Your Private Key is the key used to back up your wallet. Keep it secret and secure at all times.'
												: '12 words you can use to restore your wallet on any device. Write them down somewhere safe.'}
										</p>
										<Show
											when={current === 'private-key'}
											fallback={
												<>
													<div {...stylex.props(s.words)}>
														<For
															each={[
																'mountain',
																'river',
																'candle',
																'harbor',
																'amber',
																'violet',
																'spring',
																'ocean',
																'marble',
																'thunder',
																'willow',
																'crystal',
															]}
														>
															{(word, index) => (
																<div {...stylex.props(s.word)}>
																	<span {...stylex.props(s.number)}>
																		{index() + 1}.
																	</span>
																	{word}
																</div>
															)}
														</For>
													</div>
													<div {...stylex.props(s.actions)}>
														<button
															onClick={back}
															{...stylex.props(s.action, s.primary)}
														>
															Done
														</button>
													</div>
												</>
											}
										>
											<hr {...stylex.props(s.divider)} />
											<ul {...stylex.props(s.warnings)}>
												<li {...stylex.props(s.warning)}>
													<IconShieldCheck
														aria-hidden="true"
														{...stylex.props(s.icon)}
													/>
													Keep your private key safe
												</li>
												<li {...stylex.props(s.warning)}>
													<IconScrollText
														aria-hidden="true"
														{...stylex.props(s.icon)}
													/>
													Don't share it with anyone else
												</li>
												<li {...stylex.props(s.warning)}>
													<IconBan
														aria-hidden="true"
														{...stylex.props(s.icon)}
													/>
													If you lose it, we can't recover it
												</li>
											</ul>
											<div {...stylex.props(s.actions)}>
												<button onClick={back} {...stylex.props(s.action)}>
													Cancel
												</button>
												<button
													onClick={back}
													{...stylex.props(s.action, s.primary)}
												>
													<IconScanFace
														aria-hidden="true"
														{...stylex.props(s.icon)}
													/>
													Reveal
												</button>
											</div>
										</Show>
									</>
								}
							>
								<div {...stylex.props(s.header)}>
									<h2 {...stylex.props(s.title)}>Options</h2>
									<button
										aria-label="Close"
										onClick={close}
										{...stylex.props(s.close)}
									>
										✕
									</button>
								</div>
								<div {...stylex.props(s.rows)}>
									<button
										onClick={() => setView('private-key')}
										{...stylex.props(s.row)}
									>
										<IconLock aria-hidden="true" {...stylex.props(s.icon)} />
										View Private Key
									</button>
									<button
										onClick={() => setView('recovery')}
										{...stylex.props(s.row)}
									>
										<IconScrollText
											aria-hidden="true"
											{...stylex.props(s.icon)}
										/>
										View Recovery Phrase
									</button>
									<button
										onClick={close}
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
			<p {...stylex.props(s.hint)}>
				Click a row. The modal morphs height to match new content.
			</p>
		</div>
	)
}
