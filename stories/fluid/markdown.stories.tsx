import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../previews/preview-story'
import {
	ArticleMarkdownExample,
	FinishedMarkdownExample,
	ChatMessageMarkdownExample,
	ComponentInArticleExample,
	IslandMarkdownExample,
	ServerHtmlArticleExample,
	ServerHtmlMarkdownExample,
	ReplySizesExample,
	StreamingMarkdownExample,
	cjkReply,
	latinReply,
	wideReply,
} from './markdown-cases'

// Streamed Markdown on @pierre/words (`@celados/glaze/markdown`). Glaze
// component with no FF reference page.
const meta = { title: 'Fluid/Markdown' } satisfies Meta

export default meta

/** A support reply replayed 3 characters every 24 ms, with fades and a caret. */
export const Streaming = previewStory(() => <StreamingMarkdownExample />)

/** The same reply in the compact size a chat widget uses. */
export const StreamingCompact = previewStory(() => (
	<StreamingMarkdownExample size="compact" />
))

/** Finished text: one render in the browser, no caret, no fades. */
export const Finished = previewStory(() => <FinishedMarkdownExample />)

/** Wide code and a wide table scroll across in ScrollArea; a long fence scrolls down too. */
export const WideBlocks = previewStory(() => (
	<FinishedMarkdownExample text={wideReply} />
))

/** The wide reply streamed: blocks stay in their scroll frames as text arrives. */
export const WideBlocksStreaming = previewStory(() => (
	<StreamingMarkdownExample source={wideReply} chunk={6} />
))

/** Server content: `renderMarkdown`'s HTML string on the page's own root. */
export const ServerHtml = previewStory(() => <ServerHtmlMarkdownExample />)

/** Long-form article prose (`size="article"`): 16px type, 1.75 leading and roomier block rhythm. */
export const Article = previewStory(() => <ArticleMarkdownExample />)

/** Server-rendered article HTML with `markdown({ size: 'article' })` and `attachMarkdownActions`. */
export const ServerHtmlArticle = previewStory(() => (
	<ServerHtmlArticleExample />
))

/** A component inside an article: its own headings, lists and paragraphs keep its look. */
export const ComponentInArticle = previewStory(() => (
	<ComponentInArticleExample />
))

/** In an assistant ChatMessage (pre-wrap body): blocks keep their own spacing. */
export const InChatMessage = previewStory(() => <ChatMessageMarkdownExample />)

/** An `island-escalate` fence mounts a component that keeps its state across edits. */
export const Island = previewStory(() => <IslandMarkdownExample />)

/** A Chinese reply (paragraphs, ordered list, inline code) at both sizes in a 460px panel. */
export const CjkReply = previewStory(() => (
	<ReplySizesExample text={cjkReply} />
))

/** The same reply in English, for the leading and gaps of Latin text. */
export const LatinReply = previewStory(() => (
	<ReplySizesExample text={latinReply} />
))
