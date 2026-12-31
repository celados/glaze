import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, onCleanup, onSettled } from 'solid-js'

import { ChatMessage } from '../../src/components/chat-message'
import { attachMarkdownActions, Markdown } from '../../src/components/markdown'
import { renderMarkdown } from '../../src/primitives/markdown-html'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { markdown } from '../../src/stylex/markdown'

// A support reply as a model writes it: prose, a list, a table, code, a
// quote, a link, and CJK text, so every block kind streams past once.
export const supportReply = `## 导出白板为 PDF

可以的！在白板右上角点击 **分享 → 导出**，选择 \`PDF\` 即可。导出会保留所有图层，*隐藏图层除外*。

如果导出按钮是灰色的，通常是下面几个原因：

1. 当前账号只有 **查看** 权限
2. 白板超过了 200 个画框（免费版上限）
3. 浏览器拦截了下载弹窗

| 方案 | 画框上限 | 导出格式 |
| --- | --- | --- |
| 免费版 | 200 | PNG、PDF |
| 专业版 | 不限 | PNG、PDF、SVG |

需要批量导出时，也可以用 API：

\`\`\`ts
const pdf = await board.export({
  format: 'pdf',
  frames: 'all',
  includeHidden: false,
})
await save(pdf, 'whiteboard.pdf')
\`\`\`

> 提示：导出大文件可能需要 1–2 分钟，请不要关闭页面。

更多细节见 [导出文档](https://example.com/docs/export)。还有其他问题随时问我。`

// Blocks wider than the reply: a long code line and a table of endpoints, which
// scroll across in Glaze's ScrollArea, and a long fence, which also scrolls
// down past its 28rem cap.
export const wideReply = `Here is the request the export API expects, and what each plan allows:

\`\`\`ts
const job = await client.exports.create({ boardId: 'b_7f3a9c2e', format: 'pdf', frames: 'all', includeHidden: false, pageSize: 'A4', orientation: 'landscape' })
\`\`\`

| Plan | Frames | Formats | Hidden layers | Batch export | Endpoint |
| --- | --- | --- | --- | --- | --- |
| Free | 200 | PNG, PDF | Excluded | One board at a time | \`/v1/boards/{boardId}/exports?format=pdf\` |
| Pro | Unlimited | PNG, PDF, SVG | Optional | Up to 50 boards | \`/v1/boards/{boardId}/exports?format=svg&batch=50\` |
| Team | Unlimited | PNG, PDF, SVG, PPTX | Optional | Unlimited | \`/v1/workspaces/{workspaceId}/exports?format=pptx\` |

The job reports its progress line by line:

\`\`\`text
${Array.from({ length: 40 }, (_, i) => `[export] frame ${i + 1}/40 rendered`).join('\n')}
\`\`\`

Large boards take a minute or two.`

const s = stylex.create({
	frame: {
		width: 'min(560px, calc(100vw - 32px))',
		// Top-aligned: the stage centers its child, and a growing reply would
		// push its own first lines up.
		alignSelf: 'flex-start',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
	},
	bar: { display: 'flex', gap: 8, alignItems: 'center' },
	card: {
		padding: 16,
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
	},
	article: { fontSize: 15 },
	/** The article's first and last block bring their own margin. */
	articleCard: { paddingBlock: 0 },
	articleFrame: {
		width: 'min(680px, calc(100vw - 32px))',
		alignSelf: 'flex-start',
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
	},
	articleSurface: {
		padding: 24,
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
	},
	embed: {
		marginBlock: 16,
		padding: 12,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	embedTitle: { fontSize: size.body, lineHeight: size.bodyLine },
	embedList: { paddingInlineStart: 20 },
})

/**
 * Replays `source` the way a model streams it: `chunk` characters every
 * `interval` ms, the accumulated text each time; the reply is `aria-busy`
 * while it streams.
 */
export function StreamingMarkdownExample(props: {
	source?: string
	chunk?: number
	interval?: number
	animated?: boolean
	size?: 'default' | 'compact' | 'article'
}) {
	const source = () => props.source ?? supportReply
	const [length, setLength] = createSignal(0)
	let timer: ReturnType<typeof setInterval> | undefined
	const stop = () => {
		if (timer !== undefined) clearInterval(timer)
		timer = undefined
	}
	const replay = () => {
		stop()
		setLength(0)
		timer = setInterval(() => {
			const next = Math.min(source().length, length() + (props.chunk ?? 3))
			setLength(next)
			if (next >= source().length) stop()
		}, props.interval ?? 24)
	}
	onSettled(replay)
	onCleanup(stop)
	const streaming = () => length() < source().length
	return (
		<div {...stylex.props(s.frame)}>
			<div {...stylex.props(s.bar)}>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
					onClick={replay}
				>
					Replay
				</button>
			</div>
			<div {...stylex.props(s.card)}>
				<Markdown
					data-testid="reply"
					text={source().slice(0, length())}
					streaming={streaming()}
					animated={props.animated ?? true}
					caret="block"
					size={props.size}
				/>
			</div>
		</div>
	)
}

export function FinishedMarkdownExample(props: { text?: string }) {
	return (
		<div {...stylex.props(s.frame, s.card)}>
			<Markdown data-testid="reply" text={props.text ?? supportReply} />
		</div>
	)
}

/**
 * Server content: `renderMarkdown` once, the string set on the page's own
 * root, with `attachMarkdownActions` wiring code copy and download. Here it
 * runs in the story; in an app `renderMarkdown` runs on the server.
 */
export function ServerHtmlMarkdownExample() {
	let root!: HTMLDivElement
	onSettled(() => {
		return attachMarkdownActions(root)
	})
	const html = renderMarkdown(supportReply)
	return (
		<div {...stylex.props(s.frame, s.card)}>
			<div
				{...markdown()}
				ref={root}
				data-testid="reply"
				data-markdown="root"
				// oxlint-disable-next-line solid/no-innerhtml -- renderMarkdown drops raw HTML and rejects unsafe URLs
				innerHTML={html}
			/>
		</div>
	)
}

const articleDoc = `# Designing long-form reading surfaces

Long-form documents need more breathing room than a chat bubble. At 16px with a 1.75 line height, paragraphs hold a steady rhythm across both Latin and Chinese text.

## Rhythm and hierarchy

Headings open a new section with generous space above them while staying tied to the paragraph that follows. Lists keep items distinct without breaking the thread:

- Body copy sits at \`16px\` on a \`1.75\` reading ratio
- Paragraphs and blocks separate by \`1.25em\`
- List items separate by \`0.5em\`

### Code examples

Code blocks keep line numbers out of the copied text and decode HTML entities cleanly:

\`\`\`ts
export function clamp(n: number, lo: number, hi: number) {
  return n < lo ? lo : n > hi ? hi : n
}
\`\`\`

> Good prose styling stays out of the reader's way and lets structure do the work.

---

| Size | Type | Leading | Surface |
| --- | --- | --- | --- |
| \`compact\` | 12px | 1.7 | Chat widget |
| \`default\` | 13px | 1.7 | App replies |
| \`article\` | 16px | 1.75 | Docs & posts |`

/** Long-form article prose rendered with `<Markdown size="article" />`. */
export function ArticleMarkdownExample() {
	return (
		<div {...stylex.props(s.articleFrame, s.articleSurface)}>
			<Markdown data-testid="reply" size="article" text={articleDoc} />
		</div>
	)
}

/**
 * Server-rendered article HTML styled with `markdown({ size: 'article' })` and
 * wired with `attachMarkdownActions(root)`; the toggle exercises cleanup.
 */
export function ServerHtmlArticleExample() {
	let root!: HTMLDivElement
	const [attached, setAttached] = createSignal(true)
	createEffect(
		() => attached(),
		(on) => {
			if (!on) return
			return attachMarkdownActions(root)
		},
	)
	const html = renderMarkdown(articleDoc)
	return (
		<div {...stylex.props(s.articleFrame)}>
			<div {...stylex.props(s.bar)}>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
					onClick={() => setAttached((on) => !on)}
				>
					{attached() ? 'Detach actions' : 'Attach actions'}
				</button>
			</div>
			<div {...stylex.props(s.articleSurface)}>
				<div
					{...markdown({ size: 'article' })}
					ref={root}
					data-testid="reply"
					data-markdown="root"
					// oxlint-disable-next-line solid/no-innerhtml -- renderMarkdown drops raw HTML and rejects unsafe URLs
					innerHTML={html}
				/>
			</div>
		</div>
	)
}

/**
 * A component between two parts of an article, built from the tags prose uses:
 * the article styles words' elements only, so the card keeps its own look. Its
 * list has no margin of its own; the document reset decides, not the article.
 */
export function ComponentInArticleExample() {
	return (
		<div {...stylex.props(s.frame, s.card, s.articleCard)}>
			<div
				{...markdown({}, s.article)}
				data-testid="reply"
				data-markdown="root"
			>
				<div
					// oxlint-disable-next-line solid/no-innerhtml -- renderMarkdown drops raw HTML and rejects unsafe URLs
					innerHTML={renderMarkdown(
						'## Export limits\n\nEach plan has its own.',
					)}
				/>
				<section data-testid="embed" {...stylex.props(s.embed)}>
					<h3 {...stylex.props(s.embedTitle)}>Free plan</h3>
					<ol {...stylex.props(s.embedList)}>
						<li>200 frames</li>
						<li>PNG and PDF</li>
					</ol>
					<p>One board at a time</p>
				</section>
				<div
					// oxlint-disable-next-line solid/no-innerhtml -- renderMarkdown drops raw HTML and rejects unsafe URLs
					innerHTML={renderMarkdown('Upgrade for **batch export**.')}
				/>
			</div>
		</div>
	)
}

/** The documented chat shape: a finished reply inside an assistant ChatMessage. */
export function ChatMessageMarkdownExample() {
	return (
		<div {...stylex.props(s.frame)}>
			<ChatMessage from="user" entrance={false}>
				导出按钮是灰色的，怎么办？
			</ChatMessage>
			<ChatMessage from="assistant" entrance={false}>
				<Markdown data-testid="reply" size="compact" text={supportReply} />
			</ChatMessage>
		</div>
	)
}

const islandReply = (
	label: string,
	preface: boolean,
) => `${preface ? '补充一句：今天是工作日。\n\n' : ''}我没能在文档里找到答案，可以帮你转给人工客服：

\`\`\`island-escalate
{"id": "escalate-1", "label": "${label}"}
\`\`\`

转接后通常会在 1 个工作日内回复。`

/**
 * An `island-escalate` fence mounts a Solid component. Its click count is the
 * component's own state: "Edit the reply" adds a paragraph before the fence
 * and renames the label, and the count stays, because the `id` did not change.
 * "Close escalation" makes `accepts` reject it: the fallback text returns.
 */
export function IslandMarkdownExample() {
	const [edited, setEdited] = createSignal(false)
	const [open, setOpen] = createSignal(true)
	return (
		<div {...stylex.props(s.frame, s.card)}>
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setEdited(true)}
			>
				Edit the reply
			</button>
			<button
				type="button"
				{...button({ variant: 'secondary', size: 'compact' })}
				onClick={() => setOpen(false)}
			>
				Close escalation
			</button>
			<Markdown
				data-testid="reply"
				text={islandReply(edited() ? '联系人工' : '转人工客服', edited())}
				islands={{
					escalate: {
						fallback: '转人工客服',
						// Read again when `open` changes: a rejected island shows its fallback.
						accepts: () => open(),
						render: (data) => {
							const [count, setCount] = createSignal(0)
							return (
								<button
									type="button"
									{...button({ variant: 'primary', size: 'compact' })}
									onClick={() => setCount((n) => n + 1)}
								>
									{`${String(data().label)} · ${count()}`}
								</button>
							)
						},
					},
				}}
			/>
		</div>
	)
}

// Replies a support agent writes in a 460px chat panel: paragraphs, an
// ordered list and inline code, the shape whose leading and block gaps show.
export const cjkReply = `导出按钮是灰色的，通常是权限或套餐的限制。先确认你在这个白板里的角色：右上角头像旁边显示 **查看** 的话，只能浏览，不能导出。

可以按下面的顺序排查：

1. 打开 **分享 → 成员**，请白板所有者把你的角色改成 \`编辑\`
2. 免费版最多导出 200 个画框，超过时先在 \`设置 → 套餐\` 里升级，或者分批导出
3. 浏览器拦截了下载弹窗时，地址栏右侧会出现提示，允许 \`whiteboard.app\` 下载即可

导出完成后，文件会保存在浏览器的默认下载目录。如果还是不行，把白板链接发给我，我帮你看看。`

export const latinReply = `The export button turns grey when your role or plan does not allow it. Check your role on this board first: if the badge next to your avatar says **Viewer**, you can browse but not export.

Work through these in order:

1. Open **Share → Members** and ask the board owner to make you an \`Editor\`
2. The free plan exports up to 200 frames; upgrade in \`Settings → Plan\` or export in batches
3. If the browser blocked the download, allow \`whiteboard.app\` from the prompt in the address bar

The file lands in your browser's default downloads folder. If it still fails, send me the board link and I will take a look.`

const panel = stylex.create({
	column: {
		width: 'min(460px, calc(100vw - 32px))',
		alignSelf: 'flex-start',
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	label: {
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		marginBlockStart: 8,
	},
})

/**
 * One reply at both sizes in a 460px chat panel, to judge leading and gaps.
 * No `lang` on the reply: a chat reply rarely knows its language.
 */
export function ReplySizesExample(props: { text: string }) {
	return (
		<div {...stylex.props(panel.column)}>
			<div {...stylex.props(panel.label)}>default · 13px</div>
			<div {...stylex.props(s.card)}>
				<Markdown data-testid="reply-default" text={props.text} />
			</div>
			<div {...stylex.props(panel.label)}>compact · 12px</div>
			<div {...stylex.props(s.card)}>
				<Markdown
					data-testid="reply-compact"
					size="compact"
					text={props.text}
				/>
			</div>
		</div>
	)
}
