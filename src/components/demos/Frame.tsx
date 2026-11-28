import { useEffect, useRef, type ReactNode } from 'react'

/** The demos copy each app's own fonts; load them only when a demo gets close to the screen. */
const FONTS =
  'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600;700&family=Pacifico&family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700;800&display=swap'

export function useDemoFonts() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      if (!document.querySelector('link[data-demo-fonts]')) {
        const l = document.createElement('link')
        l.rel = 'stylesheet'
        l.href = FONTS
        l.dataset.demoFonts = ''
        document.head.appendChild(l)
      }
      io.disconnect()
    }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

export type Tab = { key: string; icon: string; label: string }

/**
 * Browser window in the portfolio's own style (linen chrome, rounded card) that hosts a
 * small working copy of an app. The app inside keeps its original look.
 */
export function DemoFrame({ hint, tabs, tab, onTab, url, view, onReset, steps, step, caption, children }: {
  hint: string
  tabs: Tab[]
  tab: string
  onTab?: (k: string) => void
  url: string
  /** changes when the app shows a new page, so the window scrolls back to the top */
  view: string
  onReset: () => void
  steps: string[]
  step: number
  caption: string
  children: ReactNode
}) {
  const ref = useDemoFonts()
  const screen = useRef<HTMLDivElement>(null)
  useEffect(() => { screen.current?.scrollTo({ top: 0 }) }, [view])
  return (
    <div className="v demo" ref={ref}>
      <div className="demo__hint" aria-hidden>
        {hint}
        <svg width="34" height="30" viewBox="0 0 34 30" fill="none"><path d="M2 4 C 14 2 26 8 28 24 M21 18 L28 26 L33 17" stroke="#8A7F82" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div className="demo__win">
        <div className="demo__bar">
          <span className="demo__dots"><i /><i /><i /></span>
          <div className="demo__tabs" role={tabs.length > 1 ? 'tablist' : undefined}>
            {tabs.map((t) => (
              <button key={t.key} type="button" role={tabs.length > 1 ? 'tab' : undefined} aria-selected={tabs.length > 1 ? tab === t.key : undefined}
                className={tab === t.key ? 'on' : ''} onClick={() => onTab?.(t.key)} tabIndex={tabs.length > 1 ? 0 : -1}>
                <span aria-hidden>{t.icon}</span>{t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="demo__addr">
          <span className="demo__url"><svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden><rect x="1" y="5" width="8" height="6" rx="1.5" stroke="currentColor" /><path d="M3 5V3.5a2 2 0 0 1 4 0V5" stroke="currentColor" /></svg>{url}</span>
          <button type="button" className="demo__reset" onClick={onReset}>↺ Reset</button>
        </div>
        <div className="demo__screen" ref={screen}>{children}</div>
      </div>
      <ol className="demo__steps">
        {steps.map((s, i) => (
          <li key={s} className={i < step ? 'done' : i === step ? 'on' : ''}><i>{i + 1}</i>{s}</li>
        ))}
      </ol>
      <p className="v-cap demo__cap">{caption}</p>
    </div>
  )
}
