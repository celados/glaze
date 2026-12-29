import {
	Popover,
	PopoverClose,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@ui-sdk/solid/popover'

// UI SDK's own Popover, unstyled, as its docs page composes it
// (node_modules/@ui-sdk/solid/docs/components/popover.md, "Usage"): the
// fixture for the conformance runner's own test (tests/conformance/runner.spec.ts),
// which proves a popup contract can be written: open it first, expect it
// visible or unmounted, type into it, snapshot its accessibility tree, run
// `checkPattern('dialog')` while it is open, in both directions. Not a Glaze
// component: stories are consumers and import UI SDK directly.
export function ConformancePopoverProbe() {
	return (
		<div>
			<Popover>
				<PopoverTrigger>Share</PopoverTrigger>
				<PopoverContent>
					<PopoverTitle>Share this document</PopoverTitle>
					<PopoverDescription>
						Anyone with the link can view it.
					</PopoverDescription>
					<label>
						Note <input name="note" />
					</label>
					<PopoverClose>Done</PopoverClose>
				</PopoverContent>
			</Popover>
			{/* Kept in the page while closed: the runner's `hidden` state. */}
			<Popover>
				<PopoverTrigger>Details</PopoverTrigger>
				<PopoverContent keepMounted>
					<PopoverTitle>Kept details</PopoverTitle>
					<PopoverClose>Close</PopoverClose>
				</PopoverContent>
			</Popover>
		</div>
	)
}
