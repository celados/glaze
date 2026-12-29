import * as stylex from '@stylexjs/stylex'
import { expect, test } from 'vitest'

import { banner, bannerStyleList } from '../../../src/stylex/banner'
import {
	card,
	cardGroup,
	cardGroupStyleList,
	cardStyleList,
} from '../../../src/stylex/card'
import { toSolid } from '../../../src/stylex/compose'
import { input, inputStyleList } from '../../../src/stylex/input'
import { table, tableStyleList } from '../../../src/stylex/table'

// Every `@celados/glaze/stylex/<name>` module exports `<name>StyleList`, the
// raw ordered StyleX lists its style functions are built from, for composing
// two looks on one element (docs/ui-sdk-migration/utilisation-layer.md).

const modules = import.meta.glob<Record<string, unknown>>(
	'../../../src/stylex/*.ts',
	{ eager: true },
)
const camel = (name: string) =>
	name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())

test('every stylex module exports its <name>StyleList', () => {
	const missing = Object.entries(modules)
		.map(
			([file, exports]) => [/([\w-]+)\.ts$/.exec(file)![1]!, exports] as const,
		)
		.filter(([name]) => name !== 'compose')
		.filter(([name, exports]) => !exports[`${camel(name)}StyleList`])
		.map(([name]) => name)
	expect(missing).toEqual([])
})

const props = (list: readonly unknown[]) =>
	toSolid(stylex.props(...(list as never[])))

test('the style functions are their lists through stylex.props', () => {
	expect(card({ selected: true }).titleText()).toEqual(
		props(cardStyleList({ selected: true }).titleText),
	)
	expect(cardGroup({ columns: 3 }).group()).toEqual(
		props(cardGroupStyleList({ columns: 3 }).group),
	)
	expect(table({ lit: true }).row()).toEqual(
		props(tableStyleList({ lit: true }).row),
	)
	const b = banner({ status: 'info' }).root()
	expect(b.class).toBe(props(bannerStyleList({ status: 'info' }).root).class)
	expect(b['data-slot']).toBe('banner')
	expect(input({ multiline: true })).toEqual(
		props(inputStyleList({ multiline: true })),
	)
})
