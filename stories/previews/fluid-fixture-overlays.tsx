import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '../../src/components/popover'
import { Spinner } from '../../src/components/spinner'
import { button } from '../../src/stylex/button'
import { input } from '../../src/stylex/input'
import { fluidFixtureOverlayStyles as o } from '../../verification/fluid/fixture-overlays.stylex'
import { fluidFixtureStyles as s } from '../../verification/fluid/fixture.stylex'

// Overlay primitives that FF has no component for:
// the popover (FF popup panel) and the spinner (FF Button's loading glyph).
// Glaze-only cases: the reference fixture
// renders nothing for them. Kept apart from fluid-fixture.tsx so parallel
// shards do not edit the same file; `FluidStage` dispatches here by case id.

export type FluidCaseOverlays = 'fluid-popover' | 'fluid-spinner'

// `tall`: more content than the viewport leaves the panel, so the body
// scrolls inside the panel's ScrollArea while the frame stays put.
const tallLines = Array.from(
	{ length: 40 },
	(_, i) => `Activity ${i + 1}: shared with the design team.`,
)

function PopoverCase(props: { mode: string }) {
	return (
		<div
			{...stylex.props(
				o.popoverStage,
				props.mode === 'top' && o.popoverStageTop,
			)}
		>
			<Popover defaultOpen={props.mode === 'open'}>
				<PopoverTrigger
					render={(trigger) => (
						<button
							{...trigger}
							data-key="trigger"
							{...button({ variant: 'secondary' })}
						>
							Share
						</button>
					)}
				/>
				<PopoverContent
					side={props.mode === 'top' ? 'top' : 'bottom'}
					align={props.mode === 'top' ? 'center' : 'start'}
				>
					<PopoverTitle>Share this file</PopoverTitle>
					<PopoverDescription>
						Anyone with the link can view it.
					</PopoverDescription>
					<input
						aria-label="Link"
						value="https://glaze.dev/f/3k9"
						readonly
						{...input()}
					/>
					<Show when={props.mode === 'tall'}>
						<For each={tallLines}>{(line) => <p data-tall-line>{line}</p>}</For>
					</Show>
					<div {...stylex.props(o.popoverActions)}>
						<PopoverClose
							render={(close) => (
								<button
									{...close}
									{...button({ variant: 'ghost', size: 'compact' })}
								>
									Cancel
								</button>
							)}
						/>
						<button
							type="button"
							{...button({ variant: 'primary', size: 'compact' })}
						>
							Copy link
						</button>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	)
}

function SpinnerCase() {
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(o.spinners)}>
				<Spinner />
				<Spinner size={24} />
				<Spinner size={16} label="Saving" />
				<span {...stylex.props(o.muted)}>
					<Spinner size={20} label={false} />
				</span>
			</div>
			<div {...stylex.props(s.row)}>
				<button type="button" aria-busy="true" disabled={true} {...button()}>
					Save
				</button>
				<button
					type="button"
					aria-busy="true"
					disabled={true}
					{...button({ variant: 'secondary' })}
				>
					Save
				</button>
			</div>
		</div>
	)
}

export const fluidCasesOverlays: Record<
	FluidCaseOverlays,
	(props: { mode: string }) => import('@solidjs/web').JSX.Element
> = {
	'fluid-popover': (props) => <PopoverCase mode={props.mode} />,
	'fluid-spinner': () => <SpinnerCase />,
}
