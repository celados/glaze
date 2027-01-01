import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import {
	playerMarker,
	videoPlayerStyles as s,
	volumeMarker,
} from '../styles/video-player.stylex'
import { bindStyleList, type StyleArg, type StyleProps } from './compose'

// `@celados/glaze/stylex/video-player`: StyleX part functions for the
// hairline-to-filmstrip optical video player (`src/components/video-player.tsx`).

export type VideoPlayerStyleOptions = {
	/** CSS aspect-ratio for the video frame (default `"16 / 10"`). */
	aspectRatio?: string
	/** Marks the captions button as active. */
	captionsOn?: boolean
}

type VideoPlayerPart =
	| 'root'
	| 'video'
	| 'poster'
	| 'bufferCanvas'
	| 'errorOverlay'
	| 'errorText'
	| 'retryButton'
	| 'playOverlay'
	| 'playPill'
	| 'playPillIcon'
	| 'replayPillIcon'
	| 'cueOverlay'
	| 'cuePill'
	| 'cueIcon'
	| 'cuePlayIcon'
	| 'captionWrap'
	| 'captionPill'
	| 'whisperTrack'
	| 'whisperFill'
	| 'controls'
	| 'railHit'
	| 'loupe'
	| 'loupeCanvas'
	| 'loupeMeta'
	| 'loupeTitle'
	| 'loupeTime'
	| 'railBox'
	| 'filmstripCanvas'
	| 'playedBar'
	| 'needle'
	| 'controlRow'
	| 'controlGroupLeft'
	| 'controlGroupRight'
	| 'iconButton'
	| 'captionsButton'
	| 'pipButton'
	| 'controlIcon'
	| 'controlPlayIcon'
	| 'controlPauseIcon'
	| 'volumeGroup'
	| 'volumeTrack'
	| 'volumeRange'
	| 'clock'
	| 'clockDivider'
	| 'clockDuration'
	| 'chapterTitle'
	| 'bookmarkButton'
	| 'bookmarkIcon'
	| 'speedButton'
	| 'screenReader'

/** Ordered StyleX styles of each VideoPlayer part. */
export function videoPlayerStyleList(
	options: VideoPlayerStyleOptions = {},
): Record<VideoPlayerPart, StyleXStyles[]> {
	return {
		root: [
			playerMarker,
			s.root,
			s.aspectRatio(options.aspectRatio ?? '16 / 10'),
		] as StyleXStyles[],
		video: [s.video],
		poster: [s.poster],
		bufferCanvas: [s.bufferCanvas],
		errorOverlay: [s.errorOverlay],
		errorText: [s.errorText],
		retryButton: [s.retryButton],
		playOverlay: [s.playOverlay],
		playPill: [s.playPill],
		playPillIcon: [s.playPillIcon],
		replayPillIcon: [s.replayPillIcon],
		cueOverlay: [s.cueOverlay],
		cuePill: [s.cuePill],
		cueIcon: [s.cueIcon],
		cuePlayIcon: [s.cuePlayIcon],
		captionWrap: [s.captionWrap],
		captionPill: [s.captionPill],
		whisperTrack: [s.whisperTrack],
		whisperFill: [s.whisperFill],
		controls: [s.controls],
		railHit: [s.railHit],
		loupe: [s.loupe],
		loupeCanvas: [s.loupeCanvas],
		loupeMeta: [s.loupeMeta],
		loupeTitle: [s.loupeTitle],
		loupeTime: [s.loupeTime],
		railBox: [s.railBox],
		filmstripCanvas: [s.filmstripCanvas],
		playedBar: [s.playedBar],
		needle: [s.needle],
		controlRow: [s.controlRow],
		controlGroupLeft: [s.controlGroupLeft],
		controlGroupRight: [s.controlGroupRight],
		iconButton: [s.iconButton],
		captionsButton: [
			s.iconButton,
			options.captionsOn ? s.iconButtonActive : null,
		] as StyleXStyles[],
		pipButton: [s.iconButton, s.pipButton],
		controlIcon: [s.controlIcon],
		controlPlayIcon: [s.controlPlayIcon],
		controlPauseIcon: [s.controlPauseIcon],
		volumeGroup: [volumeMarker, s.volumeGroup] as StyleXStyles[],
		volumeTrack: [s.volumeTrack],
		volumeRange: [s.volumeRange],
		clock: [s.clock],
		clockDivider: [s.clockDivider],
		clockDuration: [s.clockDuration],
		chapterTitle: [s.chapterTitle],
		bookmarkButton: [s.bookmarkButton],
		bookmarkIcon: [s.bookmarkIcon],
		speedButton: [s.speedButton],
		screenReader: [s.screenReader],
	}
}

/** Part style functions for the VideoPlayer component. */
export const videoPlayerStyle = (options?: VideoPlayerStyleOptions) => ({
	...bindStyleList(videoPlayerStyleList(options)),
	/** Cross-fading icon layer (`visible`: shown vs blurred-out). */
	iconLayer: (visible: boolean, ...extra: StyleArg[]): StyleProps =>
		stylex.props(s.iconLayer, !visible && s.iconLayerHidden, ...extra),
	/** Chapter micro-gap positioned along the resting hairline rail. */
	chapterGap: (pct: number, ...extra: StyleArg[]): StyleProps =>
		stylex.props(s.chapterGap, s.leftPct(pct), ...extra),
	/** Return-to-previous-spot amber notch positioned on the scrubber rail. */
	bookmarkNotch: (pct: number, ...extra: StyleArg[]): StyleProps =>
		stylex.props(s.bookmarkNotch, s.leftPct(pct), ...extra),
})
