/** Runs `work` a piece at a time while the browser is idle; `work` returns false when it's done. */
export function whenIdle(work: () => boolean): () => void {
  const w = window as Window & { requestIdleCallback?: (cb: (d: { timeRemaining(): number }) => void) => number; cancelIdleCallback?: (h: number) => void }
  let handle = 0
  let stopped = false
  const schedule = (cb: (d: { timeRemaining(): number }) => void) =>
    w.requestIdleCallback ? w.requestIdleCallback(cb) : window.setTimeout(() => cb({ timeRemaining: () => 6 }), 30)
  const step = (d: { timeRemaining(): number }) => {
    if (stopped) return
    let more = true
    while (more && d.timeRemaining() > 2) more = work()
    if (more) handle = schedule(step)
  }
  handle = schedule(step)
  return () => {
    stopped = true
    if (w.cancelIdleCallback) w.cancelIdleCallback(handle)
    else window.clearTimeout(handle)
  }
}
