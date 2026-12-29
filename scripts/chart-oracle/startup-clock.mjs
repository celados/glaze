// Freeze the startup interval, including SSR paint before hydration, in the same time domain
// as the trace clock. Merely quantizing performance.now() leaves SSR CSS startTime in an
// older native frame; Gauge caches that difference and reuses it for late-added notches.
// Keep explicit animation origins (including future ones), rather than forcing them to zero.
// After readiness, all clock APIs retain one fixed native-to-logical offset.
export const STARTUP_CLOCK = `
{
  const now = performance.now.bind(performance)
  const raf = window.requestAnimationFrame.bind(window)
  const start = Object.getOwnPropertyDescriptor(Animation.prototype, 'startTime')
  const timeline = Object.getOwnPropertyDescriptor(AnimationTimeline.prototype, 'currentTime')
  const origins = new WeakMap()
  let frozen = true, offset = 0
  const nativeTimeline = () => Number(timeline.get.call(document.timeline))
  const origin = (animation) => {
    if (!origins.has(animation)) origins.set(animation, 0)
    return origins.get(animation)
  }
  performance.now = () => frozen ? 0 : now() - offset
  window.requestAnimationFrame = (cb) => raf((t) => cb(frozen ? 0 : t - offset))
  Object.defineProperty(AnimationTimeline.prototype, 'currentTime', {
    configurable: true,
    get() {
      const value = timeline.get.call(this)
      return this === document.timeline && value !== null ? (frozen ? 0 : Number(value) - offset) : value
    },
  })
  Object.defineProperty(Animation.prototype, 'startTime', {
    configurable: true,
    get() {
      const value = start.get.call(this)
      if (value === null || this.timeline !== document.timeline) return value
      return frozen ? origin(this) : Number(value) - offset
    },
    set(value) {
      if (value !== null && this.timeline === document.timeline) {
        if (frozen) origins.set(this, Number(value))
        start.set.call(this, Number(value) + (frozen ? nativeTimeline() : offset))
      } else start.set.call(this, value)
    },
  })
  const freezeAnimations = () => {
    const time = nativeTimeline()
    for (const animation of document.getAnimations()) {
      if (animation.timeline !== document.timeline || animation.playState === 'paused') continue
      if (start.get.call(animation) !== null) start.set.call(animation, time + origin(animation))
    }
    return time
  }
  const tick = () => {
    if (!frozen) return
    freezeAnimations()
    raf(tick)
  }
  raf(tick)
  window.__releaseStartup = () => {
    offset = freezeAnimations()
    frozen = false
  }
}
`
