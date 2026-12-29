import { For } from 'solid-js'

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '../../../../src/components/select'

const fruits = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'banana', label: 'Banana' },
	{ value: 'cherry', label: 'Cherry' },
]

export const claim = '[data-slot^="select"]'

export function Fixture() {
	return (
		<>
			{/*
			 * Selects (docs/ui-sdk-migration/components/select.md, "Server HTML"): with
			 * `items` on the root the server knows the chosen label; with composed
			 * rows only, it renders the value key until the rows mount. A native
			 * form of selects submits before hydration and after it. Open by
			 * default, the list is in the server HTML and hydration claims it (UI
			 * SDK 0.1.0-beta.7, docs/ui-sdk-migration/upstream/select-ssr-open-content.issue.md);
			 * `modal={false}` lets the page's other fixtures take presses.
			 */}
			<section data-testid="selects">
				<Select items={fruits} defaultValue="banana">
					<SelectTrigger aria-label="Data select" />
					<SelectContent />
				</Select>
				<Select defaultValue="banana">
					<SelectTrigger aria-label="Composed select" />
					<SelectContent>
						<For each={fruits}>
							{(fruit) => (
								<SelectItem value={fruit.value} label={fruit.label} />
							)}
						</For>
					</SelectContent>
				</Select>
				<Select items={fruits} defaultValue="cherry" defaultOpen modal={false}>
					<SelectTrigger aria-label="Open select" />
					<SelectContent />
				</Select>
				<form id="select-prefs" name="select-prefs" action="/form-echo">
					<Select name="fruit" items={fruits} defaultValue="apple">
						<SelectTrigger aria-label="Fruit" />
						<SelectContent />
					</Select>
					<Select name="empty" items={fruits}>
						<SelectTrigger aria-label="Empty" />
						<SelectContent />
					</Select>
					<Select name="locked" items={fruits} defaultValue="apple" disabled>
						<SelectTrigger aria-label="Locked" />
						<SelectContent />
					</Select>
					<Select name="kept" items={fruits} defaultValue="cherry" readOnly>
						<SelectTrigger aria-label="Kept" />
						<SelectContent />
					</Select>
					<Select
						name="many"
						items={fruits}
						multiple
						defaultValue={['apple', 'cherry']}
					>
						<SelectTrigger aria-label="Many" />
						<SelectContent />
					</Select>
					<button type="submit">Save fruit</button>
				</form>
				<Select
					name="outside"
					items={fruits}
					defaultValue="banana"
					form="select-prefs"
				>
					<SelectTrigger aria-label="Outside" />
					<SelectContent />
				</Select>
				{/*
				 * The form rules a native select keeps without JavaScript: an
				 * outside label names the trigger, `required` blocks an empty
				 * submission, a disabled fieldset drops the select, and reset
				 * restores the defaults.
				 */}
				<form id="select-rules" name="select-rules" action="/form-echo">
					<label for="labelled-trigger">Labelled fruit</label>
					<Select name="labelled" items={fruits} defaultValue="cherry">
						<SelectTrigger id="labelled-trigger" />
						<SelectContent />
					</Select>
					<Select name="needed" items={fruits} required>
						<SelectTrigger aria-label="Needed" />
						<SelectContent />
					</Select>
					<fieldset disabled>
						<Select name="fenced" items={fruits} defaultValue="apple">
							<SelectTrigger aria-label="Fenced" />
							<SelectContent />
						</Select>
					</fieldset>
					<button type="submit">Check fruit</button>
					<button type="reset">Reset fruit</button>
				</form>
			</section>
		</>
	)
}
