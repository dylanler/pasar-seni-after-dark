import { MOODS, type StudioTuning } from './moods'
import { EASTER_EGGS, type EggDef, type EggId } from './easterEggs'

export interface StudioPerfSnapshot {
  fps: number
  frameMs: number
  drawCalls: number
  triangles: number
  geometries: number
  textures: number
  dpr: number
  qualityTier: 'ultra' | 'high' | 'balanced'
  easterEggsFound: number
  easterEggsTotal: number
  mood: string
}

export interface StudioCallbacks {
  onTuningChange: () => void
  onVolumeChange: (v: number) => void
  onTogglePhotoMode: () => void
  onFocusEgg: (egg: EggDef) => void
  onTriggerLightning: () => void
  onUiTick: (bright?: boolean) => void
}

export function createStudioHud(tuning: StudioTuning, foundEggs: Set<EggId>, cb: StudioCallbacks) {
  let open = false
  let toastTimer: number | undefined

  const panel = document.createElement('section')
  panel.id = 'studio-panel'
  panel.setAttribute('aria-label', 'Studio Director and Photo Mode controls')
  panel.hidden = true

  panel.innerHTML = `
    <div class="st-head">
      <div>
        <div class="st-eyebrow">STUDIO DIRECTOR · KJ14</div>
        <div class="st-title">Look Dev &amp; Photo Mode</div>
      </div>
      <button type="button" class="st-close" aria-label="Close Studio panel">✕</button>
    </div>

    <div class="st-section">
      <div class="st-label"><span>Cinematic Mood</span><strong id="st-mood-name">${MOODS[tuning.moodIndex].name}</strong></div>
      <div class="st-moods" role="radiogroup" aria-label="Cinematic mood presets">
        ${MOODS.map(
          (m, idx) =>
            `<button type="button" class="st-chip" data-mood="${idx}" aria-checked="${idx === tuning.moodIndex}">${m.name}</button>`,
        ).join('')}
      </div>
    </div>

    <div class="st-section st-sliders">
      <label class="st-slider">
        <span>Exposure <b id="st-val-exp">0.00</b></span>
        <input id="st-exp" type="range" min="-0.3" max="0.38" step="0.01" value="${tuning.exposureOffset}" />
      </label>
      <label class="st-slider">
        <span>Atmosphere Mist <b id="st-val-atmo">100%</b></span>
        <input id="st-atmo" type="range" min="0.25" max="1.75" step="0.05" value="${tuning.atmosphere}" />
      </label>
      <label class="st-slider">
        <span>Halation Bloom <b id="st-val-bloom">100%</b></span>
        <input id="st-bloom" type="range" min="0.4" max="1.75" step="0.05" value="${tuning.bloomScale}" />
      </label>
      <label class="st-slider">
        <span>Train Rumble Feel <b id="st-val-feel">100%</b></span>
        <input id="st-feel" type="range" min="0" max="1.6" step="0.05" value="${tuning.feelStrength}" />
      </label>
      <label class="st-slider">
        <span>Master Audio <b id="st-val-vol">78%</b></span>
        <input id="st-vol" type="range" min="0" max="1" step="0.02" value="${tuning.volume}" />
      </label>
    </div>

    <div class="st-actions">
      <button type="button" id="st-photo" class="st-btn st-btn-primary">Photo Mode <kbd>P</kbd></button>
      <button type="button" id="st-bolt" class="st-btn">Monsoon Flash <kbd>L</kbd></button>
    </div>

    <div class="st-section">
      <div class="st-label"><span>KL Easter Eggs</span><strong id="st-egg-count">${foundEggs.size} / ${EASTER_EGGS.length}</strong></div>
      <div class="st-eggs" id="st-egg-list"></div>
    </div>

    <div class="st-perf" id="st-perf">
      <span>FPS <b id="st-p-fps">60</b></span>
      <span>MS <b id="st-p-ms">16.6</b></span>
      <span>DC <b id="st-p-dc">0</b></span>
      <span>TRI <b id="st-p-tri">0</b></span>
      <span>DPR <b id="st-p-dpr">1.0</b></span>
      <span class="st-tier" id="st-p-tier">HIGH</span>
    </div>
  `

  const toast = document.createElement('div')
  toast.id = 'studio-toast'
  toast.setAttribute('role', 'status')
  toast.setAttribute('aria-live', 'polite')
  toast.hidden = true

  const photoBadge = document.createElement('button')
  photoBadge.id = 'photo-exit'
  photoBadge.type = 'button'
  photoBadge.hidden = true
  photoBadge.innerHTML = '<span>Photo Mode</span><kbd>P</kbd><span>Exit</span>'
  photoBadge.onclick = () => cb.onTogglePhotoMode()

  document.body.append(panel, toast, photoBadge)

  const moodNameEl = panel.querySelector<HTMLElement>('#st-mood-name')!
  const moodButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-mood]'))
  const eggCountEl = panel.querySelector<HTMLElement>('#st-egg-count')!
  const eggListEl = panel.querySelector<HTMLElement>('#st-egg-list')!
  const photoBtn = panel.querySelector<HTMLButtonElement>('#st-photo')!
  const boltBtn = panel.querySelector<HTMLButtonElement>('#st-bolt')!

  const expIn = panel.querySelector<HTMLInputElement>('#st-exp')!
  const atmoIn = panel.querySelector<HTMLInputElement>('#st-atmo')!
  const bloomIn = panel.querySelector<HTMLInputElement>('#st-bloom')!
  const feelIn = panel.querySelector<HTMLInputElement>('#st-feel')!
  const volIn = panel.querySelector<HTMLInputElement>('#st-vol')!

  const expVal = panel.querySelector<HTMLElement>('#st-val-exp')!
  const atmoVal = panel.querySelector<HTMLElement>('#st-val-atmo')!
  const bloomVal = panel.querySelector<HTMLElement>('#st-val-bloom')!
  const feelVal = panel.querySelector<HTMLElement>('#st-val-feel')!
  const volVal = panel.querySelector<HTMLElement>('#st-val-vol')!

  const pFps = panel.querySelector<HTMLElement>('#st-p-fps')!
  const pMs = panel.querySelector<HTMLElement>('#st-p-ms')!
  const pDc = panel.querySelector<HTMLElement>('#st-p-dc')!
  const pTri = panel.querySelector<HTMLElement>('#st-p-tri')!
  const pDpr = panel.querySelector<HTMLElement>('#st-p-dpr')!
  const pTier = panel.querySelector<HTMLElement>('#st-p-tier')!

  function renderEggs() {
    eggCountEl.textContent = `${foundEggs.size} / ${EASTER_EGGS.length}`
    eggListEl.innerHTML = EASTER_EGGS.map((egg) => {
      const has = foundEggs.has(egg.id)
      return `<button type="button" class="st-egg ${has ? 'found' : ''}" data-egg="${egg.id}" title="${
        has ? egg.subtitle : egg.hint
      }">
        <span class="st-egg-dot">${has ? '✦' : '○'}</span>
        <span class="st-egg-copy">
          <b>${has ? egg.title : 'Undiscovered KL Secret'}</b>
          <small>${has ? egg.subtitle : egg.hint}</small>
        </span>
      </button>`
    }).join('')

    eggListEl.querySelectorAll<HTMLButtonElement>('[data-egg]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.egg as EggId
        const egg = EASTER_EGGS.find((e) => e.id === id)
        if (egg) {
          cb.onUiTick(true)
          cb.onFocusEgg(egg)
        }
      }
    })
  }

  function syncMoodButtons() {
    moodNameEl.textContent = MOODS[tuning.moodIndex].name
    moodButtons.forEach((b, i) => b.setAttribute('aria-checked', String(i === tuning.moodIndex)))
  }

  moodButtons.forEach((btn) => {
    btn.onclick = () => {
      tuning.moodIndex = Number(btn.dataset.mood) || 0
      syncMoodButtons()
      cb.onUiTick(true)
      cb.onTuningChange()
    }
  })

  expIn.oninput = () => {
    tuning.exposureOffset = parseFloat(expIn.value)
    expVal.textContent = (tuning.exposureOffset >= 0 ? '+' : '') + tuning.exposureOffset.toFixed(2)
    cb.onTuningChange()
  }
  atmoIn.oninput = () => {
    tuning.atmosphere = parseFloat(atmoIn.value)
    atmoVal.textContent = Math.round(tuning.atmosphere * 100) + '%'
    cb.onTuningChange()
  }
  bloomIn.oninput = () => {
    tuning.bloomScale = parseFloat(bloomIn.value)
    bloomVal.textContent = Math.round(tuning.bloomScale * 100) + '%'
    cb.onTuningChange()
  }
  feelIn.oninput = () => {
    tuning.feelStrength = parseFloat(feelIn.value)
    feelVal.textContent = Math.round(tuning.feelStrength * 100) + '%'
    cb.onTuningChange()
  }
  volIn.oninput = () => {
    tuning.volume = parseFloat(volIn.value)
    volVal.textContent = Math.round(tuning.volume * 100) + '%'
    cb.onVolumeChange(tuning.volume)
  }

  photoBtn.onclick = () => {
    cb.onUiTick(true)
    cb.onTogglePhotoMode()
  }
  boltBtn.onclick = () => {
    cb.onUiTick(true)
    cb.onTriggerLightning()
  }
  panel.querySelector<HTMLButtonElement>('.st-close')!.onclick = () => setOpen(false)

  function setOpen(next: boolean) {
    open = next
    panel.hidden = !open
    if (open) renderEggs()
    const toggleBtn = document.querySelector<HTMLButtonElement>('#studio-toggle')
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open))
  }

  function showToast(kicker: string, title: string, subtitle: string) {
    toast.innerHTML = `<div class="st-toast-kicker">${kicker}</div><div class="st-toast-title">${title}</div><div class="st-toast-sub">${subtitle}</div>`
    toast.hidden = false
    toast.classList.remove('show')
    // force reflow so transition replays cleanly
    void toast.offsetWidth
    toast.classList.add('show')
    if (toastTimer !== undefined) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('show')
      toastTimer = window.setTimeout(() => {
        toast.hidden = true
      }, 320)
    }, 4200)
  }

  function setPhotoMode(active: boolean) {
    tuning.photoMode = active
    photoBadge.hidden = !active
    if (active && open) setOpen(false)
    photoBtn.setAttribute('aria-pressed', String(active))
  }

  function updatePerf(perf: StudioPerfSnapshot) {
    if (!open) return
    pFps.textContent = String(perf.fps)
    pMs.textContent = perf.frameMs.toFixed(1)
    pDc.textContent = String(perf.drawCalls)
    pTri.textContent = perf.triangles >= 1000 ? (perf.triangles / 1000).toFixed(1) + 'k' : String(perf.triangles)
    pDpr.textContent = perf.dpr.toFixed(2)
    pTier.textContent = perf.qualityTier.toUpperCase()
  }

  renderEggs()

  return {
    toggle: () => {
      cb.onUiTick()
      setOpen(!open)
    },
    setOpen,
    isOpen: () => open,
    renderEggs,
    showToast,
    setPhotoMode,
    updatePerf,
  }
}
