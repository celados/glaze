import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../../../src/components/scroll-area'

export const claim = '[data-slot^="scroll-area"]'

export function Fixture() {
	return (
		<ScrollArea style={{ height: '120px', width: '200px' }}>
			<ScrollAreaViewport role="region" aria-label="Server rows">
				<ScrollAreaContent>
					{Array.from({ length: 30 }, (_, index) => (
						<p style={{ margin: 0 }}>Server row {index + 1}</p>
					))}
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}
