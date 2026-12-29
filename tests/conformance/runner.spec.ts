import { expect, test } from '@playwright/test'

import { waitSettled } from '../storybook/popup-frames'
import {
	type Contract,
	judgePattern,
	type KnownProblem,
	logicalKey,
	runContract,
	type Target,
	waitForPopup,
} from './contract'

// The conformance runner's own test (tests/conformance/contract.ts), not a
// component's contract: it proves the runner can express a popup. The fixture
// is UI SDK's bare Popover (stories/previews/conformance-popover-probe.tsx,
// story Probes/ConformancePopover), so a failure here is the runner's.

const story = 'probes--conformance-popover'
const share: Target = { role: 'button', name: 'Share' }
const dialog: Target = { role: 'dialog', name: 'Share this document' }
const note: Target = { role: 'textbox', name: 'Note' }
const kept: Target = { role: 'dialog', name: 'Kept details' }
const docs = 'UI SDK popover.md'

const popoverFixture: Contract = {
	component: 'Runner fixture (UI SDK Popover)',
	directions: ['ltr', 'rtl'],
	pattern: {
		name: 'dialog',
		stories: [
			{
				story,
				// checkPattern runs on the open popup: the setup opens it first.
				root: '[role="dialog"]',
				setup: [{ click: share }],
			},
		],
	},
	scenarios: [
		{
			name: 'closed, the content is not in the page; the trigger opens it, named by its title',
			source: `${docs}: Usage, Composition`,
			story,
			steps: [
				{ expect: { target: dialog, presence: 'unmounted' } },
				{ expect: { target: share, aria: { 'aria-expanded': 'false' } } },
				{ click: share },
				{ expect: { target: dialog, presence: 'visible' } },
				{ expect: { target: share, aria: { 'aria-expanded': 'true' } } },
				{
					expect: {
						target: dialog,
						ariaSnapshot: `
- dialog "Share this document":
  - text: Note
  - textbox "Note"
  - button "Done"
`,
					},
				},
			],
		},
		{
			name: 'text typed into the open popup stays there; Escape unmounts it and focus returns to the trigger',
			source: `${docs}: Usage ("close it with ... Escape ... Focus returns to Share")`,
			story,
			setup: [{ click: share }],
			steps: [
				{ focus: note },
				{ type: 'q3 roadmap' },
				{ expect: { target: note, focused: true, value: 'q3 roadmap' } },
				{ press: 'Escape' },
				{ expect: { target: dialog, presence: 'unmounted' } },
				{ expect: { target: share, focused: true } },
			],
		},
		{
			name: 'kept mounted, the closed content is hidden, not removed',
			source: `${docs}: API Reference (keepMounted)`,
			story,
			steps: [
				{ expect: { target: kept, presence: 'hidden' } },
				{ click: { role: 'button', name: 'Details' } },
				{ expect: { target: kept, presence: 'visible' } },
			],
		},
	],
}

runContract(popoverFixture)

test.describe('conformance runner', () => {
	const known: KnownProblem = {
		rule: /^- button\[role=switch\] "A": Space should change aria-checked from "true" \(APG switch\)\.$/,
		uiSdk: '1.0.0',
		reason: 'fixture',
	}
	const header = 'checkPattern found 1 problem with the switch pattern:'
	const matching = `${header}\n- button[role=switch] "A": Space should change aria-checked from "true" (APG switch).`

	test('a known problem passes only on its own rule and version', () => {
		expect(judgePattern(matching, known, '1.0.0')).toBeNull()
		// Another problem beside it still fails.
		const more = `checkPattern found 2 problems with the switch pattern:\n- button[role=switch] "A": Space should change aria-checked from "true" (APG switch).\n- button[role=switch] "A": needs a name (APG switch).`
		expect(judgePattern(more, known, '1.0.0')).toBe(more)
		// Another rule fails.
		const other = `${header}\n- button[role=switch] "B": Space should change aria-checked from "true" (APG switch).`
		expect(judgePattern(other, known, '1.0.0')).toBe(other)
		// Another UI SDK version runs the check normally.
		expect(judgePattern(matching, known, '1.0.1')).toBe(matching)
		expect(judgePattern(null, known, '1.0.1')).toBeNull()
		// A checker that stopped reporting it makes the expectation stale.
		expect(judgePattern(null, known, '1.0.0')).toMatch(/remove the expectation/)
		// Without a known problem, any message fails.
		expect(judgePattern(matching, undefined, '1.0.0')).toBe(matching)
	})

	test('InlineStart and InlineEnd follow the direction', () => {
		expect(logicalKey('InlineStart', 'ltr')).toBe('ArrowLeft')
		expect(logicalKey('InlineEnd', 'ltr')).toBe('ArrowRight')
		expect(logicalKey('InlineStart', 'rtl')).toBe('ArrowRight')
		expect(logicalKey('Shift+InlineEnd', 'rtl')).toBe('Shift+ArrowLeft')
		expect(logicalKey('Space', 'rtl')).toBe('Space')
	})
})

// The pattern check's wait (`waitForPopup`), on a page that does what UI SDK's
// sheet does: the dialog carries `data-open` while still `hidden`, shows a
// moment later, then focus moves into it. A motion-only wait returns at once
// (nothing animates on a hidden element), and `checkPattern` then reported "has
// no open dialog" about one run in three. The popup wait returns only once the
// dialog is visible and focused.
test.describe('popup wait', () => {
	const page = `<button>Open</button>
<div role="dialog" aria-label="Sheet" data-slot="popover-content" data-open hidden>
	<input aria-label="Reminder" />
</div>
<script>
	setTimeout(() => {
		const dialog = document.querySelector('[role="dialog"]')
		dialog.hidden = false
		requestAnimationFrame(() => dialog.querySelector('input').focus())
	}, 400)
</script>`
	const state = (p: import('@playwright/test').Page) =>
		p.evaluate(() => ({
			hidden: document.querySelector<HTMLElement>('[role="dialog"]')!.hidden,
			focused: document.activeElement?.getAttribute('aria-label') ?? null,
		}))

	test('motion settling alone returns while the sheet is still hidden', async ({
		page: p,
	}) => {
		await p.setContent(page)
		await waitSettled(p, '[data-slot="popover-content"]')
		expect(await state(p)).toEqual({ hidden: true, focused: null })
	})

	test('waitForPopup returns once the sheet is visible and focus is in it', async ({
		page: p,
	}) => {
		await p.setContent(page)
		await waitForPopup(p, {
			root: '[role="dialog"]',
			focus: { role: 'textbox', name: 'Reminder' },
			content: '[data-slot="popover-content"]',
		})
		expect(await state(p)).toEqual({ hidden: false, focused: 'Reminder' })
	})

	test('without an expected focus, waitForPopup still waits until the sheet shows', async ({
		page: p,
	}) => {
		await p.setContent(page)
		await waitForPopup(p, {
			root: '[role="dialog"]',
			content: '[data-slot="popover-content"]',
		})
		expect((await state(p)).hidden).toBe(false)
	})
})
