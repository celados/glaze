import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Avatar on UI SDK (docs/ui-sdk-migration/components/avatar.md): the picture,
// the initials, the name in both states, groups and Glaze's layering.

const story = (name: string) => `fluid-avatar--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const avatar = (page: Page, name: string) =>
	page
		.locator('[data-slot="avatar"]')
		.filter({ has: page.locator(`img[alt="${name}"], :text-is("${name}")`) })

test.describe('Avatar', () => {
	test('a picture shows with its name; initials stand in otherwise', async ({
		page,
	}) => {
		const done = await open(page, 'sizes')
		const picture = page.getByRole('img', { name: 'Grace Hopper' })
		await expect(picture).toBeVisible()
		await expect(avatar(page, 'Grace Hopper').first()).toHaveAttribute(
			'data-loading-status',
			'loaded',
		)
		await expect
			.poll(() =>
				page
					.locator('[data-slot="avatar"]')
					.evaluateAll((nodes) =>
						nodes.slice(0, 3).map((n) => n.getBoundingClientRect().width),
					),
			)
			.toEqual([20, 36, 48])
		const fallback = page.locator('[data-slot="avatar-fallback"]').first()
		await expect(fallback).toContainText('AL')
		await expect(fallback.getByText('Ada Lovelace')).toHaveCount(1)
		done()
	})

	test('a broken picture falls back to the initials and keeps the name', async ({
		page,
	}) => {
		const done = await open(page, 'fallback')
		await expect(page.locator('[data-readout="status"]')).toHaveText('error')
		const failed = page.locator('[data-slot="avatar"]').filter({
			has: page.locator('[data-slot="avatar-fallback"]', { hasText: 'BI' }),
		})
		await expect(failed).toHaveAttribute('data-loading-status', 'error')
		await expect(page.getByText('Broken Image', { exact: true })).toHaveCount(1)
		await expect(
			page.locator('[data-slot="avatar-fallback"]', { hasText: 'C' }).last(),
		).toContainText('Custom')
		done()
	})

	test('a failed picture recovers when its source changes', async ({
		page,
	}) => {
		const done = await open(page, 'recovery')
		const root = page.locator('[data-slot="avatar"]')
		await expect(root).toHaveAttribute('data-loading-status', 'error')
		await page.getByRole('button', { name: 'Swap picture' }).click()
		await expect(root).toHaveAttribute('data-loading-status', 'loaded')
		await expect(
			page.getByRole('img', { name: 'Katherine Johnson' }),
		).toBeVisible()
		await expect(page.locator('[data-slot="avatar-fallback"]')).toHaveCount(0)
		await page.getByRole('button', { name: 'Swap picture' }).click()
		await expect(root).toHaveAttribute('data-loading-status', 'error')
		await expect(page.locator('[data-slot="avatar-fallback"]')).toHaveCount(1)
		done()
	})

	test('a group overlaps its avatars and counts the rest', async ({ page }) => {
		const done = await open(page, 'group')
		const boxes = await page
			.getByRole('group', { name: 'Reviewers' })
			.locator('[data-slot="avatar"]')
			.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect()))
		expect(boxes).toHaveLength(4)
		for (let i = 1; i < boxes.length; i++)
			expect(boxes[i]!.left).toBeLessThan(boxes[i - 1]!.right)
		await expect(page.getByText('+3')).toBeVisible()
		done()
	})

	test('a tinted tile takes its hue behind ink initials', async ({ page }) => {
		const done = await open(page, 'toned')
		const tiles = await page
			.locator('[data-slot="avatar-fallback"]')
			.evaluateAll((nodes) =>
				nodes.map((n) => getComputedStyle(n).backgroundColor),
			)
		expect(new Set(tiles).size).toBe(4)
		done()
	})

	test('an avatar that acts is a named button', async ({ page }) => {
		const done = await open(page, 'interactive')
		await page.getByRole('button', { name: 'Open profile' }).click()
		await expect(page.locator('[data-readout="opened"]')).toHaveText('1')
		done()
	})

	test('composed from the layers: the same names and states as the pre-bound avatars', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const prefix of ['Composed', 'Pre-bound']) {
			await expect(
				page.getByRole('img', { name: `${prefix} picture` }),
			).toBeVisible()
			await expect(
				page.getByText(`${prefix} broken`, { exact: true }),
			).toHaveCount(1)
		}
		const statuses = await page
			.locator('[data-slot="avatar"]')
			.evaluateAll((nodes) =>
				nodes.map((n) => n.getAttribute('data-loading-status')),
			)
		expect(statuses).toEqual(['loaded', 'error', 'loaded', 'error'])
		done()
	})

	test('unmounting leaves no avatar alive', async ({ page }) => {
		const done = await open(page, 'recovery')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Swap picture' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="avatar"]'),
			)
			await switchStory(page, story('recovery'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="avatar"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="avatar"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="avatar"]'))
			.toBe(0)
		done()
	})
})
