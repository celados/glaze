import type { JSX } from '@solidjs/web'

import { colors, font, size } from '@celados/glaze/tokens.stylex'
import { Link, Title } from '@solidjs/meta'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import type { PageEntry } from '../content/pages'
import type { DocPageData } from '../content/types'

import { pageEntry } from '../content/pages'
import { buildPagePrompt } from '../lib/install-prompt'
import { ffHref, sdkHref } from '../lib/links'
import { sectionId } from '../lib/section-id'
import { pageHeader } from '../styles/page-header'
import { ApiTable } from './api-table'
import { CopyPromptButton } from './copy-prompt'
import { PageHeading, PageTitle } from './page-heading'
import { PatternSourceView } from './pattern-source'
import { PlaygroundView } from './playground'
import { Preview } from './preview'
import { Prose } from './prose'

// FF's DocPage and DocSection (lib/docs/DocPage.tsx) over its docs layout
// (app/docs/layout.tsx): a 680px column, 32px between blocks, each section
// 24px more above its title, the title 8px over its text and 16px between
// the rest. Type is FF's site roles: display, title, body (13/20, muted).
const s = stylex.create({
	// Inside FF's column (pageHeader.column): 24px in, 32px between blocks.
	page: {
		paddingInline: 24,
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
	},
	header: { display: 'flex', flexDirection: 'column', gap: 8 },
	sources: {
		margin: 0,
		display: 'flex',
		flexWrap: 'wrap',
		gap: 12,
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	source: { color: 'inherit' },
	// FF's inline code chip (globals.css `code:not(pre code)`), as in Prose.
	code: {
		paddingBlock: 1,
		paddingInline: 4,
		borderRadius: 4,
		fontFamily: font.mono,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.foreground,
		backgroundColor: 'light-dark(#ebebed, #2c2c2c)',
	},
	section: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		paddingTop: 24,
	},
	// FF's per-page Installation: the title over its note on the left, the
	// copy button centered on the right; the note wraps plainly up to it.
	install: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
	},
	installText: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
	},
	installNote: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	installButton: { width: 'fit-content', flexShrink: 0 },
	heading: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.title,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
	},
	sectionTitle: {
		marginBottom: -8,
		color: colors.foreground,
		fontSize: size.title,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
	},
})

/**
 * A one-line description with its `code` spans as <code>: the catalog lines in
 * discovery-groups.json are written with backticks.
 */
function inlineCode(text: string) {
	return text
		.split('`')
		.map((part, i) =>
			i % 2 === 1 ? <code {...stylex.props(s.code)}>{part}</code> : part,
		)
}

/** Pages with no Installation row: the start pages, About, the patterns (their Source is the install). */
const NO_INSTALL = /^(start|about|patterns?|pattern-.*)$/

/**
 * FF's Installation row on every doc page: "Copy prompt" copies a brief for a
 * coding agent scoped to this page (its module, first example, props), themed
 * as set in the panel.
 */
function PageInstall(props: { entry: PageEntry; page: DocPageData }) {
	return (
		<div {...stylex.props(s.install)}>
			<div {...stylex.props(s.installText)}>
				<h2 {...stylex.props(s.heading)}>Installation</h2>
				<p {...stylex.props(s.installNote)}>
					One prompt for your coding agent: install command, usage, props.
				</p>
			</div>
			<CopyPromptButton
				label="Copy prompt"
				prompt={(settings) =>
					buildPagePrompt(settings, props.entry, props.page)
				}
				styles={s.installButton}
			/>
		</div>
	)
}

/**
 * A doc page: title and description from its meta, where it comes from (FF's
 * page, UI SDK's, a pattern's upstream), the intro, each section's text and
 * example, the design details, a pattern's source to copy, the API reference.
 */
export function DocPage(props: {
	slug: string
	page: DocPageData
	/** Blocks after the page's own, in its column (the Introduction's Installation). */
	after?: JSX.Element
}) {
	const entry = () => pageEntry(props.slug)
	return (
		<article {...stylex.props(pageHeader.column)}>
			<div {...stylex.props(s.page)}>
				<Title>{`${entry().title} · Glaze`}</Title>
				{/* The page as Markdown, for agents (also served here on Accept: text/markdown). */}
				<Link
					rel="alternate"
					type="text/markdown"
					href={`${entry().href}.md`}
				/>
				<header {...stylex.props(s.header)}>
					<PageHeading href={entry().href}>
						<PageTitle>{entry().title}</PageTitle>
					</PageHeading>
					<p {...stylex.props(pageHeader.description)}>
						{inlineCode(entry().description)}
					</p>
					<Show when={entry().ff || entry().sdk || entry().upstream}>
						<p {...stylex.props(s.sources)}>
							<Show when={entry().ff}>
								{(ff) => (
									<a
										href={ffHref(ff())}
										rel="external"
										{...stylex.props(s.source)}
									>
										Design: Fluid Functionalism ↗
									</a>
								)}
							</Show>
							<Show when={entry().sdk}>
								{(sdk) => (
									<a
										href={sdkHref(sdk())}
										rel="external"
										{...stylex.props(s.source)}
									>
										Behavior: UI SDK ↗
									</a>
								)}
							</Show>
							<Show when={entry().upstream}>
								{(upstream) => (
									<a
										href={upstream().href}
										rel="external"
										{...stylex.props(s.source)}
									>
										Derived from {upstream().name} ↗
									</a>
								)}
							</Show>
						</p>
					</Show>
				</header>
				<Show when={props.page.intro}>
					{(intro) => <Prose text={intro()} />}
				</Show>
				<Show when={!NO_INSTALL.test(entry().group)}>
					<PageInstall entry={entry()} page={props.page} />
				</Show>
				<For each={props.page.sections}>
					{(section) => (
						<section id={sectionId(section.title)} {...stylex.props(s.section)}>
							<h2 {...stylex.props(s.heading, s.sectionTitle)}>
								{section.title}
							</h2>
							<Show when={section.text}>
								{(text) => <Prose text={text()} />}
							</Show>
							<Show when={section.example}>
								{(example) => <Preview example={example()} />}
							</Show>
							<Show when={section.playground}>
								{(playground) => <PlaygroundView playground={playground()} />}
							</Show>
						</section>
					)}
				</For>
				<Show when={props.page.design}>
					{(design) => (
						<section id="design-details" {...stylex.props(s.section)}>
							<h2 {...stylex.props(s.heading, s.sectionTitle)}>
								Design details
							</h2>
							<Prose text={design()} />
						</section>
					)}
				</Show>
				<Show when={props.page.source}>
					{(source) => (
						<section id="source" {...stylex.props(s.section)}>
							<h2 {...stylex.props(s.heading, s.sectionTitle)}>Source</h2>
							<PatternSourceView source={source()} />
						</section>
					)}
				</Show>
				<Show when={props.page.api}>
					{(api) => (
						<section id="api-reference" {...stylex.props(s.section)}>
							<h2 {...stylex.props(s.heading, s.sectionTitle)}>
								API reference
							</h2>
							<ApiTable parts={api()} />
						</section>
					)}
				</Show>
				{props.after}
			</div>
		</article>
	)
}
