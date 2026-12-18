import { useCallback, useEffect, useRef, useState } from 'react'
import { createIslandScene } from './islandScene'

const LAYER_KEYS = ['mobile', 'backend', 'automation', 'device']

function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function scrollToSection(id, reduce) {
  // Proje kartı bulunamazsa (ör. ileride kaldırılırsa) Projeler bölümüne in.
  const el = document.getElementById(id) || (id.startsWith('proj-') ? document.getElementById('projects') : null)
  if (!el) return
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

// Ada sahnesi + üstündeki HTML katman işaretleri. ArchitectureMap bunu React.lazy ile yükler;
// three.js yalnız bu parçayla iner.
export default function IslandCanvas({ copy, reduce, onReady, onError }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const markerRefs = useRef({})
  const cardRef = useRef(null)
  const activeRef = useRef(null)
  const sideRef = useRef({ key: null, side: 'above' })
  const [active, setActiveState] = useState(null)

  const layers = copy.layers
  const byKey = Object.fromEntries(layers.map((l) => [l.key, l]))

  const setActive = useCallback((key) => {
    activeRef.current = key
    setActiveState(key)
    sceneRef.current?.setActive(key)
  }, [])

  // İşaretleri ve etiket kartını her karede 3B noktalara taşı (React yeniden çizmeden).
  const place = useCallback(() => {
    const scene = sceneRef.current
    const wrap = wrapRef.current
    if (!scene || !wrap) return
    for (const key of LAYER_KEYS) {
      const el = markerRefs.current[key]
      const a = scene.anchor(key)
      if (el && a) el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
    const card = cardRef.current
    const key = activeRef.current
    if (card && key) {
      const a = scene.anchor(key)
      if (!a) return
      const W = wrap.clientWidth
      const H = wrap.clientHeight
      const cw = card.offsetWidth
      const ch = card.offsetHeight
      const clampX = (x) => Math.min(Math.max(x, 8), W - cw - 8)
      const clampY = (y) => Math.min(Math.max(y, 8), H - ch - 8)
      const g = key === 'core' ? 10 : 30
      if (card.dataset.key !== key) return // içerik henüz çizilmedi
      const pts = scene.avoid()
      // "alt" seçeneği nesnenin tabanının altından başlar, kendi nesnesini örtmez
      const baseY = Math.max(a.y, ...pts.filter((p) => p.key === key).map((p) => p.y))
      const rect = {
        above: () => [clampX(a.x - cw / 2), a.y - ch - g],
        below: () => [clampX(a.x - cw / 2), baseY + 16],
        left: () => [a.x - cw - 20, clampY(a.y - ch / 2 + 6)],
        right: () => [a.x + 20, clampY(a.y - ch / 2 + 6)],
      }
      // Yön, kart açıldığında bir kez seçilir (her karede sıçramasın): taşmayan ve en az nesne örten yan.
      if (sideRef.current.key !== key) {
        for (const k of LAYER_KEYS) if (k !== key) pts.push({ key: k, ...scene.anchor(k) })
        let best = 'above'
        let bestScore = Infinity
        for (const [side, fn] of Object.entries(rect)) {
          const [x, y] = fn()
          const out = x < 4 || y < 4 || x + cw > W - 4 || y + ch > H - 4
          let score = out ? 100 : 0
          for (const p of pts) if (p.x > x - 10 && p.x < x + cw + 10 && p.y > y - 10 && p.y < y + ch + 10) score += p.key === key ? 3 : 1
          score += { above: 0, below: 0.3, left: 0.5, right: 0.5 }[side]
          if (score < bestScore) {
            bestScore = score
            best = side
          }
        }
        sideRef.current = { key, side: best }
      }
      let [x, y] = rect[sideRef.current.side]()
      x = clampX(x)
      y = clampY(y)
      card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    }
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    // Tuval her kurulumda yeniden yaratılır: kaybedilmiş bir bağlamı (StrictMode, yeniden bağlama) yeniden kullanmamak için.
    const canvas = document.createElement('canvas')
    canvas.className = 'absolute inset-0 h-full w-full'
    canvas.setAttribute('aria-hidden', 'true')
    canvasRef.current.appendChild(canvas)
    let scene
    try {
      const mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
      scene = createIslandScene({
        canvas,
        theme: currentTheme(),
        reduced: !!reduce,
        mobile,
        onFrame: () => place(),
        onReady: () => onReady?.(),
      })
    } catch (err) {
      canvas.remove()
      onError?.(err)
      return undefined
    }
    sceneRef.current = scene

    const ro = new ResizeObserver(() => scene.resize(wrap.clientWidth, wrap.clientHeight))
    ro.observe(wrap)
    scene.resize(wrap.clientWidth, wrap.clientHeight)

    // Görünmüyorken çizme.
    let inView = true
    const sync = () => scene.setRunning(inView && document.visibilityState === 'visible')
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    io.observe(wrap)
    document.addEventListener('visibilitychange', sync)

    const mo = new MutationObserver(() => scene.setTheme(currentTheme()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const onLost = (e) => {
      e.preventDefault()
      onError?.(new Error('webglcontextlost'))
    }
    canvas.addEventListener('webglcontextlost', onLost)

    return () => {
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', onLost)
      sceneRef.current = null
      scene.dispose()
      canvas.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    sceneRef.current?.setReduced(!!reduce)
  }, [reduce])

  // Kart açılınca yerini hemen hesapla (durağan modda döngü yok).
  useEffect(() => {
    place()
  }, [active, place])

  // ---- işaretçi: fare üstüne gelince etiket, tıklayınca bölüme git; dokunmada ilk dokunuş etiket, ikincisi git
  const down = useRef(null)
  const local = (e) => {
    const r = wrapRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !sceneRef.current) return
    const key = sceneRef.current.pick(...local(e))
    if (key !== activeRef.current) setActive(key)
    canvasRef.current.style.cursor = key && key !== 'core' ? 'pointer' : 'default'
  }
  const onPointerLeave = (e) => {
    if (e.pointerType === 'mouse') setActive(null)
  }
  const onPointerDown = (e) => {
    down.current = { x: e.clientX, y: e.clientY, t: performance.now() }
  }
  const onPointerUp = (e) => {
    const d = down.current
    down.current = null
    if (!d || !sceneRef.current) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 600) return
    const key = sceneRef.current.pick(...local(e))
    if (e.pointerType === 'mouse') {
      if (key && key !== 'core') scrollToSection(byKey[key].target, reduce)
      return
    }
    if (!key) setActive(null)
    else if (key === activeRef.current && key !== 'core') scrollToSection(byKey[key].target, reduce)
    else setActive(key)
  }

  const shown = active === 'core' ? copy.coreCard : byKey[active]

  return (
    <div ref={wrapRef} className="island-stage absolute inset-0">
      <div
        ref={canvasRef}
        role="img"
        aria-label={copy.sceneLabel}
        className="absolute inset-0"
        style={{ touchAction: 'pan-y' }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />

      {layers.map((layer) => (
        <button
          key={layer.key}
          type="button"
          ref={(el) => {
            markerRefs.current[layer.key] = el
          }}
          aria-label={`${layer.code} — ${layer.title} — ${layer.detail}. ${layer.goLabel || copy.goLabel}`}
          onFocus={() => setActive(layer.key)}
          onBlur={() => setActive(null)}
          onMouseEnter={() => setActive(layer.key)}
          onMouseLeave={() => setActive(null)}
          onClick={() => scrollToSection(layer.target, reduce)}
          className={`island-marker absolute left-0 top-0 z-10 ${active === layer.key ? 'is-active' : ''}`}
        >
          {layer.code.slice(0, 2)}
        </button>
      ))}

      <div
        ref={cardRef}
        data-key={active || ''}
        aria-hidden="true"
        className={`island-card pointer-events-none absolute left-0 top-0 z-20 w-[172px] rounded-xl border border-line/90 bg-ink/90 px-3 py-2.5 backdrop-blur-md ${shown ? 'is-open' : ''}`}
      >
        {shown && (
          <>
            <span className="block font-mono text-[9px] tracking-[0.12em] text-faint">{shown.code}</span>
            <strong className="mt-0.5 block font-display text-[12.5px] font-semibold leading-snug text-text">{shown.title}</strong>
            <span className="mt-2 block border-t border-line/70 pt-2 font-mono text-[10px] leading-snug text-muted">{shown.detail}</span>
            {active !== 'core' && <span className="mt-1.5 block font-mono text-[9px] tracking-[0.08em] text-accent">{shown.goShort || copy.goShort}</span>}
          </>
        )}
      </div>
    </div>
  )
}
