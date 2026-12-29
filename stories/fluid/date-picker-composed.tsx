import { ControlFrame } from '@celados/glaze/primitives/control-frame'
import {
	datePickerStyle,
	datePickerStyleList,
} from '@celados/glaze/stylex/date-picker'
import { scrollAreaStyle } from '@celados/glaze/stylex/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	CalendarDay,
	CalendarGrid,
	CalendarHeading,
	CalendarNext,
	CalendarPrevious,
	CalendarWeekday,
	CalendarWeekdays,
	CalendarWeeks,
	DatePicker,
	DatePickerContent,
	DatePickerInput,
	DatePickerTrigger,
	type CalendarDayState,
} from '@ui-sdk/solid/date-picker'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaThumb,
	ScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area'
import { createSignal } from 'solid-js'

import { DatePicker as GlazeDatePicker } from '../../src/components/date-picker'
import {
	IconCalendar,
	IconChevronLeft,
	IconChevronRight,
} from '../../src/components/icons'
import { size } from '../../src/styles/tokens.stylex'

// "Composed from the layers": a date picker built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/date-picker`), the control frame
// (`primitives/control-frame`) and the look (`stylex/date-picker`). The
// pre-bound one sits beside it; tests/storybook/date-picker.spec.ts checks
// that both behave alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
})

export function DatePickerComposed() {
	const d = datePickerStyle()
	const panel = datePickerStyleList()
	const sa = scrollAreaStyle()
	const [box, setBox] = createSignal<HTMLElement>()
	return (
		<div {...stylex.props(s.column)}>
			<DatePicker
				locale="en-US"
				today="2026-10-16"
				defaultValue="2026-10-14"
				{...d.root()}
			>
				<ControlFrame ref={setBox} {...d.frame()}>
					<DatePickerInput
						aria-label="Composed"
						data-frame-control=""
						{...d.input()}
					/>
					<DatePickerTrigger aria-label="Choose composed date" {...d.trigger()}>
						<IconCalendar aria-hidden="true" {...d.actionIcon()} />
					</DatePickerTrigger>
				</ControlFrame>
				<DatePickerContent anchor={box()} sideOffset={6} {...d.content()}>
					<ScrollArea {...sa.root(panel.scroll)}>
						<ScrollAreaViewport {...sa.viewport(panel.viewport)}>
							<ScrollAreaContent {...sa.content(panel.body)}>
								<div {...d.header()}>
									<CalendarPrevious {...d.nav()}>
										<IconChevronLeft aria-hidden="true" {...d.navIcon()} />
									</CalendarPrevious>
									<CalendarHeading {...d.heading()} />
									<CalendarNext {...d.nav()}>
										<IconChevronRight aria-hidden="true" {...d.navIcon()} />
									</CalendarNext>
								</div>
								<CalendarGrid {...d.grid()}>
									<CalendarWeekdays>
										{(index) => (
											<CalendarWeekday index={index} {...d.weekday()} />
										)}
									</CalendarWeekdays>
									<CalendarWeeks>
										{(cell) => (
											<CalendarDay value={cell.date} {...d.day()}>
												{(state: CalendarDayState) => (
													<>
														<span {...d.band()} />
														<span {...d.mark()}>{state.label}</span>
													</>
												)}
											</CalendarDay>
										)}
									</CalendarWeeks>
								</CalendarGrid>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar {...sa.scrollbar()}>
							<ScrollAreaThumb {...sa.thumb()} />
						</ScrollAreaScrollbar>
					</ScrollArea>
				</DatePickerContent>
			</DatePicker>
			<GlazeDatePicker
				locale="en-US"
				today="2026-10-16"
				defaultValue="2026-10-14"
				label="Pre-bound"
				triggerLabel="Choose pre-bound date"
			/>
		</div>
	)
}
