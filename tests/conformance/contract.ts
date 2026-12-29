import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import {
	startFrames,
	stopFrames,
	waitMidFlight,
	waitSettled,
	type Frame,
} from '../storybook/popup-frames'
import { collectErrors, openStory } from '../storybook/story'

// Conformance contracts (docs/ui-sdk-migration/plan.md §5.3): a component's
// keyboard, focus and ARIA behavior written as data, from the WAI-ARIA APG
// pattern and UI SDK's documented behavior, never recorded from an old
// implementation. `<component>.contract.ts` defines its contracts and runs
// them itself (`runContract(...)` at the end of the file): Playwright collects
// every `tests/conformance/*.contract.ts` (playwright.config.ts `testMatch`), so a
// new component adds its file and edits no shared list.
//
// Everything is addressed the way assistive technology sees it: a target is a
// role and an accessible name, and expectations read ARIA state, focus,
// visibility and the accessibility tree, never a class or a framework
// attribute. A popup or a list is reached the way a user reaches it: `setup`
// steps open it first, and `checkPattern` runs after them. A popup contract
// names its content (`popup`), so steps can wait on its motion, sample its
// frames, and the pattern check waits until the popup is really open
// (`waitForPopup`).

/**
 * An element by role and accessible name (exact), or a test id a story sets on
 * an element that has no role of its own.
 */
export type Target =
	| { role: Parameters<Page['getByRole']>[0]; name: string; nth?: number }
	| { testId: string }

/** Text direction a scenario runs in; set on `<html dir>` after the story opens. */
export type Direction = 'ltr' | 'rtl'

export type Step =
	/** Moves focus to the target, as a script would. */
	| { focus: Target }
	/**
	 * Presses a key where focus is (Playwright's names: `Space`, `Enter`, `Tab`,
	 * `Shift+Tab`). `InlineStart` / `InlineEnd` are the arrow toward the start /
	 * end of the line: ArrowLeft / ArrowRight left to right, swapped right to
	 * left.
	 */
	| { press: string }
	/** Types text where focus is, key by key. */
	| { type: string }
	/** Clicks the target, or the visible text that labels it. */
	| { click: Target | { text: string } }
	/** Presses the page outside every popup (near a viewport corner no popup covers). */
	| { clickOutside: true }
	/** Waits until the contract's popup has no enter or exit motion left. */
	| { settle: true }
	/**
	 * Waits until the popup is mid-flight in that phase (opacity strictly between
	 * 0.2 and 0.8), polled every frame; with the 5× `tempo` global an
	 * interruption lands inside the motion at any refresh rate.
	 */
	| { midFlight: 'enter' | 'exit' }
	/** Starts sampling the popup's frames for a later `motion` expectation. */
	| { sample: true }
	| { expect: Expectation }

export type Expectation =
	| TargetExpectation
	/** Focus is on `<body>`: nothing took it (a popup rendered open). */
	| { focusOnBody: true }
	/** No element is left `inert` or `data-ending-style` (a popup fully left). */
	| { inertFree: true }
	/** What the frames sampled since `sample` show (stops the sampling). */
	| { motion: MotionExpectation }

export type MotionExpectation =
	/**
	 * The exit painted at least `minFrames` frames in motion
	 * (`data-ending-style`, opacity strictly between 0.02 and 0.98), one of them
	 * mid-way (opacity 0.3–0.7, part of the scale), opacity never rose during it,
	 * and the last painted frame reached the hidden pose before the popup left.
	 * Sample at the 5× tempo, so the count does not hang on the refresh rate.
	 */
	| { exitPlayed: { minFrames: number; hiddenScale: number } }
	/**
	 * Closed mid-enter: the exit starts from the pose the enter reached, only
	 * falls, and the popup leaves.
	 */
	| { exitTookOver: true }
	/** The popup was never removed and settled shown (opacity 1). */
	| { stayedShown: true }

export type TargetExpectation = {
	target: Target
	/** Focus is on the target (not on `body`, not elsewhere). */
	focused?: boolean
	/** ARIA attributes, `null` for absent: `{ 'aria-checked': 'true' }`. */
	aria?: Record<string, string | null>
	/** The target is not focusable or not operable. */
	disabled?: boolean
	/**
	 * `visible`: rendered and visible. `hidden`: in the page but not visible
	 * (kept mounted). `unmounted`: no element with that role and name exists,
	 * hidden or not.
	 */
	presence?: 'visible' | 'hidden' | 'unmounted'
	/**
	 * The target's accessibility tree, as Playwright's `toMatchAriaSnapshot`
	 * reads it.
	 */
	ariaSnapshot?: string
	/** The target's value (an input's text). */
	value?: string
	/** The target's accessible description. */
	description?: string
	/** The target's `aria-controls` is the id of this element. */
	controls?: Target
}

export type Scenario = {
	name: string
	/** Where the behavior is specified: an APG section or a UI SDK docs line. */
	source: string
	story: string
	/** Story args (`{ modal: 'true' }`). */
	args?: Record<string, string>
	/** Toolbar globals: `{ tempo: '5' }` slows every motion tier 5×. */
	globals?: Record<string, string>
	/**
	 * Steps that bring the widget to the state the scenario starts from (open a
	 * popup).
	 */
	setup?: Step[]
	steps: Step[]
}

/**
 * A `checkPattern` problem the contract knows about, scoped to one rule (`rule`
 * matches one problem line exactly), one UI SDK version (the installed
 * `@ui-sdk/core`) and the story it is recorded on. With another version, the
 * check runs normally. A problem line the rule does not match still fails, and
 * so does a check that passes (the expectation is stale: remove it).
 */
export type KnownProblem = {
	rule: RegExp
	uiSdk: string
	/**
	 * Why the problem is not the component's to fix, and where it is recorded: a
	 * checker defect names its upstream draft
	 * (`docs/ui-sdk-migration/upstream/*.issue.md`); an accepted upstream
	 * behavior deviation names its decisions.md entry.
	 */
	reason: string
}

export type PatternStory = {
	story: string
	/** Story args (`{ modal: 'trap-focus' }`). */
	args?: Record<string, string>
	/**
	 * The element passed to `checkPattern` (a popup's trigger finds the popup). A
	 * story with several widgets lists one entry per root; the check's name then
	 * includes the root.
	 */
	root: string
	/** Steps run before the check: open a menu or a dialog first. */
	setup?: Step[]
	/**
	 * In a popup contract, where focus is once the popup has opened; the check
	 * waits for it (see `waitForPopup`).
	 */
	focus?: Target
	known?: KnownProblem
}

export type Contract = {
	component: string
	/** UI SDK's `checkPattern` run on each listed story, at the given root. */
	pattern?: {
		name: import('@ui-sdk/core/testing').Pattern
		stories: PatternStory[]
	}
	/**
	 * Every scenario and pattern check runs once per direction; `['ltr']` by
	 * default.
	 */
	directions?: Direction[]
	/**
	 * A popup's content, as a selector (`[data-slot="popover-content"]`): what
	 * `settle`, `midFlight`, `sample` and `motion` read, and what a pattern check
	 * waits on before it runs.
	 */
	popup?: { content: string }
	scenarios: Scenario[]
}

const installedCore = JSON.parse(
	readFileSync(
		createRequire(import.meta.url).resolve('@ui-sdk/core/package.json'),
		'utf8',
	),
) as { version: string; celados?: { upstream: string } }

/**
 * The installed UI SDK core version, what a `KnownProblem` is scoped to: the
 * upstream version, also under the Celados repack Glaze installs
 * (`<upstream>-celados.<n>`, which names its upstream in `celados.upstream`).
 */
export const uiSdkVersion: string =
	installedCore.celados?.upstream.split('@').pop() ?? installedCore.version

/**
 * By role and name; `hidden` also finds elements outside the accessibility
 * tree.
 */
const locate = (page: Page, target: Target, hidden = false): Locator => {
	if ('testId' in target) return page.getByTestId(target.testId)
	// Playwright ignores an empty name, so `name: ''` would match any element
	// of the role, an unnamed one included: a role target names its element.
	if (!target.name)
		throw new Error(`a ${target.role} target needs its accessible name`)
	const loc = page.getByRole(target.role, {
		name: target.name,
		exact: true,
		includeHidden: hidden,
	})
	return target.nth !== undefined ? loc.nth(target.nth) : loc
}

/**
 * Waits until a popup is open for a user, in this order: `root` is visible (in
 * the page and not `hidden`: UI SDK can mark a sheet `data-open` a moment
 * before it shows it), focus is where the pattern says it lands, and the
 * content's enter has settled. Only then may a check run once; a checker with
 * keyboard side effects is never retried.
 */
export async function waitForPopup(
	page: Page,
	{ root, focus, content }: { root: string; focus?: Target; content: string },
) {
	await expect(page.locator(root)).toBeVisible()
	if (focus) await expect(locate(page, focus)).toBeFocused()
	await waitSettled(page, content)
}

/** Motion frames sampled since a `sample` step, read once. */
type Sampling = { frames?: Frame[]; started: boolean }

/**
 * A point near a viewport corner that no popup covers: a bottom sheet spans the
 * bottom corners, a top-anchored panel the top ones. Corners in order: bottom
 * end, bottom start, top end, top start.
 */
function outsidePoint(page: Page) {
	return page.evaluate(() => {
		const popups =
			'[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="tooltip"]'
		const { innerWidth: w, innerHeight: h } = window
		const corners = [
			{ x: w - 10, y: h - 10 },
			{ x: 10, y: h - 10 },
			{ x: w - 10, y: 10 },
			{ x: 10, y: 10 },
		]
		const outside = corners.find(
			({ x, y }) => !document.elementFromPoint(x, y)?.closest(popups),
		)
		if (!outside) throw new Error('clickOutside: a popup covers every corner')
		return outside
	})
}

function popupOf(contract: Contract, step: string) {
	if (!contract.popup)
		throw new Error(`${step} needs the contract's \`popup\` selector`)
	return contract.popup.content
}

export const logicalKey = (key: string, direction: Direction) =>
	key
		.replace(
			/\bInlineStart\b/,
			direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft',
		)
		.replace(/\bInlineEnd\b/, direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight')

async function run(
	page: Page,
	step: Step,
	direction: Direction,
	contract: Contract,
	sampling: Sampling,
) {
	if ('focus' in step) await locate(page, step.focus).focus()
	else if ('press' in step)
		await page.keyboard.press(logicalKey(step.press, direction))
	else if ('type' in step) await page.keyboard.type(step.type)
	else if ('click' in step)
		await ('text' in step.click
			? page.getByText(step.click.text, { exact: true }).click()
			: locate(page, step.click).click())
	else if ('clickOutside' in step) {
		const point = await outsidePoint(page)
		await page.mouse.click(point.x, point.y)
	} else if ('settle' in step)
		await waitSettled(page, popupOf(contract, 'settle'))
	else if ('midFlight' in step)
		await waitMidFlight(page, popupOf(contract, 'midFlight'), step.midFlight)
	else if ('sample' in step) {
		await startFrames(page, popupOf(contract, 'sample'))
		sampling.started = true
	} else if ('focusOnBody' in step.expect)
		expect(
			await page.evaluate(() => document.activeElement === document.body),
			'focus is on <body>',
		).toBe(true)
	else if ('inertFree' in step.expect)
		await expect
			.poll(() =>
				page.evaluate(
					() =>
						document.querySelectorAll('[inert], [data-ending-style]').length,
				),
			)
			.toBe(0)
	else if ('motion' in step.expect) {
		expect(sampling.started, 'a `sample` step comes first').toBe(true)
		sampling.frames ??= (await stopFrames(page)).frames
		expectMotion(sampling.frames, step.expect.motion)
	} else {
		const {
			target,
			focused,
			aria,
			disabled,
			presence,
			ariaSnapshot,
			value,
			description,
			controls,
		} = step.expect
		const element = locate(page, target)
		const anywhere = locate(page, target, true)
		if (presence === 'unmounted') await expect(anywhere).toHaveCount(0)
		else if (presence === 'visible') await expect(element).toBeVisible()
		else if (presence === 'hidden') {
			await expect(anywhere).toHaveCount(1)
			await expect(anywhere).toBeHidden()
		}
		if (focused !== undefined)
			await (focused
				? expect(element).toBeFocused()
				: expect(element).not.toBeFocused())
		for (const [name, expected] of Object.entries(aria ?? {}))
			await (expected === null
				? expect(element).not.toHaveAttribute(name)
				: expect(element).toHaveAttribute(name, expected))
		if (disabled !== undefined)
			await (disabled
				? expect(element).toBeDisabled()
				: expect(element).toBeEnabled())
		if (ariaSnapshot !== undefined)
			await expect(element).toMatchAriaSnapshot(ariaSnapshot)
		if (value !== undefined) await expect(element).toHaveValue(value)
		if (description !== undefined)
			await expect(element).toHaveAccessibleDescription(description)
		if (controls !== undefined) {
			const id = await element.getAttribute('aria-controls')
			expect(id, 'aria-controls').toBeTruthy()
			await expect(locate(page, controls)).toHaveAttribute('id', id!)
		}
	}
	// After a key, focus never falls to the page (checkPattern's rule too).
	if ('press' in step || 'type' in step)
		expect(
			await page.evaluate(() => document.activeElement !== document.body),
			`focus fell to <body> after ${'press' in step ? `pressing ${step.press}` : 'typing'}`,
		).toBe(true)
}

function expectMotion(frames: Frame[], rule: MotionExpectation) {
	if ('exitPlayed' in rule) {
		const exit = frames.filter((f) => f.present && f.ending)
		// Frames in motion, not a cut to the hidden pose that is then held.
		const moving = exit.filter((f) => f.opacity > 0.02 && f.opacity < 0.98)
		expect(moving.length).toBeGreaterThanOrEqual(rule.exitPlayed.minFrames)
		const mid = moving.find((f) => f.opacity > 0.3 && f.opacity < 0.7)
		expect(mid).toBeDefined()
		expect(mid!.sy).toBeGreaterThan(rule.exitPlayed.hiddenScale)
		expect(mid!.sy).toBeLessThan(1)
		for (let i = 1; i < exit.length; i++)
			expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity + 1e-6)
		const last = exit.at(-1)!
		expect(last.opacity).toBeLessThanOrEqual(0.02)
		expect(Math.abs(last.sy - rule.exitPlayed.hiddenScale)).toBeLessThanOrEqual(
			0.003,
		)
		expect(frames.at(-1)!.present).toBe(false)
	} else if ('exitTookOver' in rule) {
		// CSS shortens a reversed transition in proportion to how far it got, so
		// the exit is shorter than the full tween; it must not jump back up.
		const shown = frames.filter((f) => f.present)
		const firstExit = shown.findIndex((f) => f.ending)
		expect(firstExit).toBeGreaterThan(0)
		const enterPeak = shown[firstExit - 1]!.opacity
		expect(enterPeak).toBeGreaterThan(0)
		expect(enterPeak).toBeLessThan(1)
		const exit = shown.slice(firstExit)
		expect(exit[0]!.opacity).toBeLessThanOrEqual(enterPeak + 1e-6)
		for (let i = 1; i < exit.length; i++)
			expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity + 1e-6)
		expect(frames.at(-1)!.present).toBe(false)
	} else {
		const firstShown = frames.findIndex((f) => f.present)
		expect(firstShown).toBeGreaterThanOrEqual(0)
		expect(frames.slice(firstShown).every((f) => f.present)).toBe(true)
		expect(frames.at(-1)).toMatchObject({
			opacity: 1,
			ending: false,
			inert: false,
		})
	}
}

async function open(
	page: Page,
	story: string,
	direction: Direction,
	{
		args,
		globals,
	}: { args?: Record<string, string>; globals?: Record<string, string> } = {},
) {
	await openStory(page, story, globals ?? {}, args ?? {})
	if (direction === 'rtl')
		await page.evaluate(() =>
			document.documentElement.setAttribute('dir', 'rtl'),
		)
}

/** Runs `checkPattern` in the page; the thrown message, or null. */
async function checkPatternIn(page: Page, root: string, pattern: string) {
	return page.evaluate(
		async ({ root, pattern }) => {
			const kit = await (
				globalThis as unknown as {
					__uiSdkTesting: () => Promise<typeof import('@ui-sdk/core/testing')>
				}
			).__uiSdkTesting()
			const element = document.querySelector(root)
			if (!element) return `no element matches ${root}`
			try {
				await kit.checkPattern(
					element,
					pattern as import('@ui-sdk/core/testing').Pattern,
				)
				return null
			} catch (error) {
				return (error as Error).message
			}
		},
		{ root, pattern },
	)
}

/**
 * What a `checkPattern` result means given a known problem: `null` when it
 * passes the contract, else the failure to report. Exported for the runner's
 * own tests (tests/conformance/runner.spec.ts).
 */
export function judgePattern(
	message: string | null,
	known: KnownProblem | undefined,
	version: string = uiSdkVersion,
): string | null {
	if (!known || known.uiSdk !== version) return message
	if (message === null)
		return `checkPattern passed, but the contract expects the known problem ${known.rule} on UI SDK ${known.uiSdk}: the checker is fixed, remove the expectation`
	const problems = message.split('\n').filter((line) => line.startsWith('- '))
	const unknown = problems.filter((line) => !known.rule.test(line))
	if (!problems.length || unknown.length) return message
	return null
}

/**
 * Registers one Playwright test per scenario and direction, and per
 * `checkPattern` story.
 */
export function runContract(contract: Contract) {
	const directions = contract.directions ?? ['ltr']
	test.describe(`${contract.component} conformance`, () => {
		for (const direction of directions) {
			const suffix = directions.length > 1 ? ` [${direction}]` : ''
			for (const scenario of contract.scenarios)
				test(`${scenario.name} (${scenario.source})${suffix}`, async ({
					page,
				}) => {
					const errors = collectErrors(page)
					await open(page, scenario.story, direction, scenario)
					const sampling: Sampling = { started: false }
					for (const step of [...(scenario.setup ?? []), ...scenario.steps])
						await run(page, step, direction, contract, sampling)
					expect(errors).toEqual([])
				})
			const stories = contract.pattern?.stories ?? []
			const at = (pattern: PatternStory) =>
				`${pattern.story}${pattern.args ? ` ${JSON.stringify(pattern.args)}` : ''}`
			for (const pattern of stories)
				test(`checkPattern '${contract.pattern!.name}' on ${at(pattern)}${stories.filter((other) => at(other) === at(pattern)).length > 1 ? ` at ${pattern.root}` : ''}${suffix}`, async ({
					page,
				}, info) => {
					const errors = collectErrors(page)
					await open(page, pattern.story, direction, pattern)
					const sampling: Sampling = { started: false }
					for (const step of pattern.setup ?? [])
						await run(page, step, direction, contract, sampling)
					// A popup is checked once it is really open, never retried.
					if (contract.popup)
						await waitForPopup(page, {
							root: pattern.root,
							focus: pattern.focus,
							content: contract.popup.content,
						})
					const message = await checkPatternIn(
						page,
						pattern.root,
						contract.pattern!.name,
					)
					if (pattern.known && message !== null)
						info.annotations.push({
							type: 'known upstream problem',
							description: `${pattern.known.reason} (UI SDK ${pattern.known.uiSdk})`,
						})
					expect(judgePattern(message, pattern.known)).toBeNull()
					expect(errors).toEqual([])
				})
		}
	})
}
