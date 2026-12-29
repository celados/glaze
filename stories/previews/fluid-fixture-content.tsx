import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type {
	IconComponent,
	IconComponentProps,
} from '../../src/primitives/icon'

import { Badge } from '../../src/components/badge'
import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '../../src/components/banner'
import {
	Card,
	CardAction,
	CardButton,
	CardContent,
	CardDescription,
	CardEyebrow,
	CardFeature,
	CardFooter,
	CardGroup,
	CardHeader,
	CardImage,
	CardMedia,
	CardTitle,
} from '../../src/components/card'
import { button } from '../../src/stylex/button'
import { contentFixtureStyles as f } from '../../verification/fluid/fixture-content.stylex'
import {
	badgeColorNames,
	badgeLabel,
	bannerContrasts,
	bannerCopy,
	bannerStatuses,
	cardFeatures,
	cardImage,
	cardLogos,
	cardRows,
	cardSelectedInitial,
	contentIcons,
	type ContentCase,
	type ContentIconName,
} from '../../verification/fluid/fixture-data-content'
import { hueColor } from '../../verification/fluid/hue-colors'

// Content-component cases of the render comparison, mirroring
// the removed FF reference app's fixture-content.tsx.

// The same Lucide markup the FF reference fixture renders.
function icon(name: ContentIconName): IconComponent {
	return (props: IconComponentProps) => (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={props.size ?? 16}
			height={props.size ?? 16}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={props.strokeWidth ?? 2}
			stroke-linecap="round"
			stroke-linejoin="round"
			class={props.class}
			style={props.style}
			aria-hidden="true"
		>
			<For each={contentIcons[name]}>
				{(shape) =>
					shape.tag === 'path' ? (
						<path d={shape.d} />
					) : shape.tag === 'rect' ? (
						<rect
							x={shape.x}
							y={shape.y}
							width={shape.width}
							height={shape.height}
							rx={shape.rx}
						/>
					) : (
						<circle cx={shape.cx} cy={shape.cy} r={shape.r} />
					)
				}
			</For>
		</svg>
	)
}
const icons = Object.fromEntries(
	(Object.keys(contentIcons) as ContentIconName[]).map((name) => [
		name,
		icon(name),
	]),
) as Record<ContentIconName, IconComponent>

function BadgeCase() {
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': 'column',
				gap: '16px',
				width: '480px',
			}}
		>
			<For each={['solid', 'dot'] as const}>
				{(variant) => (
					<div
						data-row={variant}
						style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '8px' }}
					>
						<For each={badgeColorNames}>
							{(color) => (
								<Badge
									variant={variant}
									color={hueColor(color)}
									data-key={`${variant}-${color}`}
								>
									{badgeLabel(color)}
								</Badge>
							)}
						</For>
					</div>
				)}
			</For>
		</div>
	)
}

const noop = () => {}

function CardCase(props: { mode: string }) {
	const [selected, setSelected] = createSignal<number>(cardSelectedInitial)
	const [dismissed, setDismissed] = createSignal(false)
	const pick = (i: number) => () => setSelected(i)
	const mode = props.mode
	if (mode === 'list' || mode === 'grid')
		return (
			<div style={{ width: mode === 'list' ? '360px' : '560px' }}>
				<CardGroup columns={mode === 'list' ? 1 : 2}>
					<For each={cardRows.slice(0, mode === 'list' ? 3 : 4)}>
						{(row, i) => (
							<Card
								label={row.title}
								selected={selected() === i()}
								onClick={pick(i())}
							>
								<CardHeader>
									<CardMedia icon={icons[row.icon]} />
									<Show when={row.eyebrow}>
										<CardEyebrow>{row.eyebrow}</CardEyebrow>
									</Show>
									<CardTitle>{row.title}</CardTitle>
									<CardDescription>{row.description}</CardDescription>
								</CardHeader>
							</Card>
						)}
					</For>
				</CardGroup>
			</div>
		)
	if (mode === 'separated')
		return (
			<div style={{ width: '560px' }}>
				<CardGroup columns={2} border="outlined" separated>
					<For each={cardRows}>
						{(row, i) => (
							<Card
								label={row.title}
								selected={selected() === i()}
								onClick={pick(i())}
							>
								<CardHeader>
									<CardMedia icon={icons[row.icon]} />
									<CardTitle>{row.title}</CardTitle>
									<CardDescription>{row.description}</CardDescription>
								</CardHeader>
								<CardFooter>
									<CardButton onClick={noop}>{row.action}</CardButton>
								</CardFooter>
							</Card>
						)}
					</For>
				</CardGroup>
			</div>
		)
	if (mode === 'inline')
		return (
			<div style={{ width: '420px' }}>
				<CardGroup orientation="inline" border="outlined">
					<For each={cardRows.slice(0, 3)}>
						{(row, i) => (
							<Card
								label={row.title}
								selected={selected() === i()}
								onClick={pick(i())}
								dismissible={i() === 0}
								onDismiss={noop}
							>
								<CardMedia icon={icons[row.icon]} />
								<CardHeader>
									<CardTitle>{row.title}</CardTitle>
									<CardDescription>{row.description}</CardDescription>
								</CardHeader>
								<CardFooter>
									<CardButton onClick={noop}>{row.action}</CardButton>
								</CardFooter>
							</Card>
						)}
					</For>
				</CardGroup>
			</div>
		)
	if (mode === 'media')
		return (
			<div style={{ width: '560px' }}>
				<CardGroup columns={2} border="outlined" separated>
					<For each={cardRows.slice(0, 2)}>
						{(row, i) => (
							<Card
								label={i() === 1 ? row.title : undefined}
								onClick={i() === 1 ? noop : undefined}
								dismissible
								onDismiss={noop}
							>
								<CardImage src={cardImage} alt="" />
								<CardHeader>
									<CardMedia logo={cardLogos} logoAlt="" />
									<CardTitle>{row.title}</CardTitle>
									<CardDescription>{row.description}</CardDescription>
								</CardHeader>
								<CardContent>
									<For each={cardFeatures}>
										{(f) => (
											<CardFeature
												icon={icons[f.icon]}
												title={f.title}
												description={f.description}
											/>
										)}
									</For>
								</CardContent>
								<CardFooter>
									<CardButton variant="secondary" onClick={noop}>
										{row.action}
									</CardButton>
								</CardFooter>
							</Card>
						)}
					</For>
				</CardGroup>
			</div>
		)
	if (mode === 'inline-image')
		return (
			<div style={{ width: '520px' }}>
				<CardGroup orientation="inline" border="outlined">
					<For each={cardRows.slice(0, 2)}>
						{(row, i) => (
							<Card
								label={row.title}
								selected={selected() === i()}
								onClick={pick(i())}
								dismissible
								dismissOnHover={false}
								onDismiss={noop}
							>
								<CardImage src={cardImage} alt="" />
								<CardHeader>
									<CardTitle>{row.title}</CardTitle>
									<CardDescription>{row.description}</CardDescription>
								</CardHeader>
								<CardFooter>
									<CardButton variant="primary" onClick={noop}>
										{row.action}
									</CardButton>
									<CardButton variant="secondary" onClick={noop}>
										Later
									</CardButton>
								</CardFooter>
							</Card>
						)}
					</For>
				</CardGroup>
			</div>
		)
	return (
		<div
			style={{
				display: 'flex',
				'flex-direction': 'column',
				gap: '16px',
				width: '360px',
			}}
		>
			<Card href="#standalone" label="Notifications" data-key="link">
				<CardHeader>
					<CardEyebrow>Settings</CardEyebrow>
					<CardTitle>Notifications</CardTitle>
					<CardDescription>Choose what reaches your inbox.</CardDescription>
					<CardAction>
						<CardButton variant="ghost" onClick={noop}>
							Manage
						</CardButton>
					</CardAction>
				</CardHeader>
			</Card>
			<Show when={!dismissed()}>
				<Card
					dismissible
					dismissOnHover={false}
					onDismiss={() => setDismissed(true)}
					data-key="rich"
				>
					<CardHeader>
						<CardMedia icon={icons.bell} />
						<CardTitle>Digest</CardTitle>
						<CardDescription>
							What lands in your inbox, and when.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<For each={cardFeatures}>
							{(f) => (
								<CardFeature
									icon={icons[f.icon]}
									title={f.title}
									description={f.description}
								/>
							)}
						</For>
					</CardContent>
					<CardFooter>
						<CardButton variant="primary" onClick={noop}>
							Save
						</CardButton>
						<CardButton variant="secondary" icon={icons.plus} onClick={noop}>
							Add
						</CardButton>
						<CardButton variant="ghost" onClick={noop}>
							Skip
						</CardButton>
						<CardButton variant="link" href="#docs" external>
							Docs
						</CardButton>
					</CardFooter>
				</Card>
			</Show>
		</div>
	)
}

function BannerCase(props: { mode: string }) {
	const [open, setOpen] = createSignal(true)
	const mode = props.mode
	const column = (gap: string, width: string) => ({
		display: 'flex',
		'flex-direction': 'column' as const,
		gap,
		width,
	})
	if (mode === 'detail')
		return (
			<div style={column('12px', '520px')}>
				<Banner
					status="warning"
					contrast="high"
					dismissible
					data-key="described"
				>
					<BannerTitle>{bannerCopy.detailTitle}</BannerTitle>
					<BannerDescription>{bannerCopy.detailDescription}</BannerDescription>
					<BannerActions>
						<BannerAction variant="primary">Review</BannerAction>
						<BannerAction variant="secondary">Remind me</BannerAction>
						<BannerAction variant="ghost" href="#learn" external>
							Learn more
						</BannerAction>
					</BannerActions>
				</Banner>
				<Banner status="info" data-key="trailing">
					<BannerTitle>{bannerCopy.shortTitle}</BannerTitle>
					<BannerActions>
						<BannerAction variant="ghost">Later</BannerAction>
						<BannerAction variant="primary">Upgrade</BannerAction>
					</BannerActions>
				</Banner>
				<div style={{ width: '300px' }}>
					<Banner status="success" contrast="high" data-key="narrow">
						<BannerTitle>{bannerCopy.narrowTitle}</BannerTitle>
						<BannerActions>
							<BannerAction variant="primary">Update</BannerAction>
							<BannerAction variant="ghost">Skip</BannerAction>
						</BannerActions>
					</Banner>
				</div>
				<Banner status="default" icon={icons.bell} dismissible data-key="icon">
					<BannerTitle>Notifications are paused</BannerTitle>
				</Banner>
			</div>
		)
	if (mode === 'fixed')
		return (
			<div style={{ width: '520px' }} {...stylex.attrs(f.frame)}>
				<Banner
					variant="fixed"
					status="info"
					contrast="high"
					dismissible
					data-key="fixed"
				>
					<BannerTitle>{bannerCopy.shortTitle}</BannerTitle>
					<BannerActions>
						<BannerAction variant="primary">Upgrade</BannerAction>
					</BannerActions>
				</Banner>
				<p {...stylex.attrs(f.plainBlock)}>{bannerCopy.content}</p>
			</div>
		)
	if (mode === 'motion' || mode === 'fixed-motion') {
		const fixed = mode === 'fixed-motion'
		return (
			<div style={{ width: '480px' }}>
				<button
					type="button"
					data-key="toggle"
					onClick={() => setOpen((o) => !o)}
					{...button({ variant: 'secondary' })}
				>
					{bannerCopy.toggle}
				</button>
				<div
					style={{
						display: 'flex',
						'flex-direction': 'column',
						gap: fixed ? '0px' : '12px',
						'margin-top': '16px',
					}}
					{...stylex.attrs(fixed && f.frame)}
				>
					<Banner
						open={open()}
						variant={fixed ? 'fixed' : 'inline'}
						status="info"
						dismissible
						onDismiss={() => setOpen(false)}
						data-key="banner"
					>
						<BannerTitle>{bannerCopy.motionTitle}</BannerTitle>
						<BannerDescription>
							{bannerCopy.motionDescription}
						</BannerDescription>
					</Banner>
					<p
						data-key="content"
						{...stylex.attrs(fixed ? f.plainBlock : f.framedBlock)}
					>
						{bannerCopy.content}
					</p>
				</div>
			</div>
		)
	}
	return (
		<div style={column('12px', '520px')}>
			<For each={bannerContrasts}>
				{(contrast) => (
					<For each={bannerStatuses}>
						{(status) => (
							<Banner
								status={status}
								contrast={contrast}
								dismissible
								data-key={`${status}-${contrast}`}
							>
								<BannerTitle>{bannerCopy.title(status, contrast)}</BannerTitle>
							</Banner>
						)}
					</For>
				)}
			</For>
		</div>
	)
}

export function ContentCaseView(props: {
	id: ContentCase
	mode: string
}): JSX.Element {
	if (props.id === 'fluid-badge') return <BadgeCase />
	if (props.id === 'fluid-card') return <CardCase mode={props.mode} />
	if (props.id === 'fluid-banner') return <BannerCase mode={props.mode} />
	return null
}
