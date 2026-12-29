/**
 * Lightbox: a fullscreen image viewer that morphs from its trigger, built on
 * native scroll snapping and View Transitions, with pinch / wheel / double-tap
 * zoom, pull to dismiss and a scroll-linked thumbnail strip. Unstyled.
 *
 * A Glaze primitive UI SDK does not have, ported to Solid from ramka
 * (https://github.com/arturbien/ramka, MIT, `vendor/ramka-LICENSE`):
 * the gesture, zoom, pull and morph engines are ramka's own code; the parts
 * were rewritten for Solid. See docs/provenance.md.
 */
export { Lightbox } from '../lightbox/root'
export type {
	LightboxProps,
	LightboxBeforeOpenContext,
	LightboxBeforeCloseContext,
} from '../lightbox/root'
export {
	LightboxTrigger,
	useOptionalLightboxTriggerContext,
} from '../lightbox/trigger'
export type {
	LightboxTriggerProps,
	LightboxTriggerRenderState,
	LightboxCrossfade,
} from '../lightbox/trigger'
export { LightboxPortal } from '../lightbox/portal'
export type { LightboxPortalProps } from '../lightbox/portal'
export { LightboxBackdrop } from '../lightbox/backdrop'
export type { LightboxBackdropProps } from '../lightbox/backdrop'
export { LightboxContent } from '../lightbox/content'
export type { LightboxContentProps } from '../lightbox/content'
export { LightboxClose } from '../lightbox/close'
export type { LightboxCloseProps } from '../lightbox/close'
export { LightboxSlides } from '../lightbox/slides'
export type { LightboxSlidesProps } from '../lightbox/slides'
export { LightboxSlide } from '../lightbox/slide'
export type { LightboxSlideProps } from '../lightbox/slide'
export { LightboxItem } from '../lightbox/item'
export type {
	LightboxItemProps,
	LightboxItemRenderState,
} from '../lightbox/item'
export {
	useLightboxItemContext,
	useOptionalLightboxItemContext,
} from '../lightbox/item-context'
export { LightboxMedia } from '../lightbox/media'
export type { LightboxMediaProps } from '../lightbox/media'
export { LightboxCaption } from '../lightbox/caption'
export type { LightboxCaptionProps } from '../lightbox/caption'
export { LightboxCounter } from '../lightbox/counter'
export type { LightboxCounterProps } from '../lightbox/counter'
export { LightboxPrevious } from '../lightbox/previous'
export type { LightboxPreviousProps } from '../lightbox/previous'
export { LightboxNext } from '../lightbox/next'
export type { LightboxNextProps } from '../lightbox/next'
export { LightboxZoom } from '../lightbox/zoom'
export type {
	LightboxZoomProps,
	LightboxZoomRef,
	LightboxZoomState,
} from '../lightbox/zoom'
export { LightboxZoomIn } from '../lightbox/zoom-in'
export type { LightboxZoomInProps } from '../lightbox/zoom-in'
export { LightboxZoomOut } from '../lightbox/zoom-out'
export type { LightboxZoomOutProps } from '../lightbox/zoom-out'
export { LightboxThumbnailStrip } from '../lightbox/thumbnail-strip'
export type { LightboxThumbnailStripProps } from '../lightbox/thumbnail-strip'
export { LightboxThumbnailStripTrack } from '../lightbox/thumbnail-strip-track'
export type { LightboxThumbnailStripTrackProps } from '../lightbox/thumbnail-strip-track'
export { LightboxThumbnailGroup } from '../lightbox/thumbnail-group'
export { LightboxThumbnail } from '../lightbox/thumbnail'
export type { LightboxThumbnailProps } from '../lightbox/thumbnail'
export { useLightboxContext } from '../lightbox/context'
export { useZoomContext } from '../lightbox/zoom-context'
export type { ZoomContextValue as LightboxZoomContextValue } from '../lightbox/zoom-context'
export type {
	NavigationSource,
	LightboxCloseOptions,
} from '../lightbox/context'
// The styling contract: the data attributes each part carries and the CSS
// variables the lightbox writes (pull and zoom progress, transition timing).
export {
	LightboxTriggerDataAttributes,
	LightboxPortalDataAttributes,
	LightboxContentDataAttributes,
	LightboxBackdropDataAttributes,
	LightboxCloseDataAttributes,
	LightboxItemDataAttributes,
	LightboxMediaDataAttributes,
	LightboxSlidesDataAttributes,
	LightboxSlideDataAttributes,
	LightboxPreviousDataAttributes,
	LightboxNextDataAttributes,
	LightboxCounterDataAttributes,
	LightboxCaptionDataAttributes,
	LightboxThumbnailGroupDataAttributes,
	LightboxThumbnailDataAttributes,
	LightboxThumbnailStripDataAttributes,
	LightboxZoomDataAttributes,
	LightboxZoomInDataAttributes,
	LightboxZoomOutDataAttributes,
	LightboxDocumentDataAttributes,
} from '../lightbox/lightbox-data-attributes'
export {
	LightboxContentCssVars,
	LightboxBackdropCssVars,
	LightboxDocumentCssVars,
	LightboxSlidesCssVars,
	LightboxThumbnailStripCssVars,
} from '../lightbox/lightbox-css-vars'
