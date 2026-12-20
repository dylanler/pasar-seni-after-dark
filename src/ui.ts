import type { Sound } from './sound'
const paths = {
  camera:
    '<path d="M9 4h6l1.7 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3z"/><circle cx="12" cy="13" r="4"/>',
  rain: '<path d="M5 14a4.5 4.5 0 0 1 .4-8.5A6.5 6.5 0 0 1 17.7 7 3.6 3.6 0 0 1 19 14M9 13l-1 3m6-3-1 3m4 2-1 3m-5-3-1 3m-4-3-1 3"/>',
  heavy:
    '<path d="M5 14a4.5 4.5 0 0 1 .4-8.5A6.5 6.5 0 0 1 17.7 7 3.6 3.6 0 0 1 19 14M10 13l-4 8m9-8-4 8m7-4-2 4"/>',
  moon: '<path d="M20.9 13.8A9 9 0 0 1 10 3a9 9 0 1 0 10.9 10.8Z"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  train:
    '<rect x="4.5" y="2.5" width="15" height="16" rx="4"/><path d="M5 6h14m-14 6h14M12 6v6M8 15.2h.5m7 0h.5M8 18.5l-3 3m11-3 3 3"/>',
  drag: '<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 6v4"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  normal: '<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>',
  eye: '<path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
}
const svg = (name: keyof typeof paths) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  paths[name] +
  '</svg>'
const $ = <T extends HTMLElement = HTMLButtonElement>(selector: string) => document.querySelector<T>(selector)!
export const views = [
  'Cutaway Diorama',
  'Platform Bench POV',
  'Concourse Gantries',
  'Train Approaching',
  'Rainy Street Exit',
  'Free Orbit',
  'Central Market Link',
  'Platform Doors',
]
const weathers = ['Drizzle', 'Heavy Monsoon', 'Clear']
const icons = ['rain', 'heavy', 'moon'] as const
export function hud(sound: Sound, view: (n: number) => void, weather: (n: number) => void, callTrain: () => void) {
  const panel = $('#hud'),
    call = $('#call'),
    audio = $('#audio'),
    full = $('#fullscreen'),
    show = $('#show')
  function close() {
    document.querySelectorAll<HTMLElement>('.options').forEach((el) => (el.hidden = true))
    document.querySelectorAll('nav [aria-expanded]').forEach((el) => el.setAttribute('aria-expanded', 'false'))
  }
  function picker(id: string, items: string[], onSelect: (n: number) => void) {
    const btn = $('#' + id),
      options = $('#' + id + 's')
    const head = id === 'camera' ? 'Camera preset' : 'Rain intensity'
    options.innerHTML =
      '<div class="eyebrow">' +
      head +
      '</div>' +
      items
        .map(
          (item, i) =>
            '<button role="menuitemradio">' +
            (id === 'camera' ? '<small>0' + (i + 1) + '</small>' : svg(icons[i])) +
            '<span>' +
            item +
            '</span>' +
            svg('check') +
            '</button>',
        )
        .join('')
    const buttons = Array.from(options.querySelectorAll('button'))
    function select(i: number) {
      btn.innerHTML = svg(id === 'camera' ? 'camera' : icons[i]) + '<span>' + items[i] + '</span>' + svg('up')
      btn.setAttribute('aria-label', head + ', ' + items[i])
      btn.title = items[i]
      buttons.forEach((ele, n) => ele.setAttribute('aria-checked', String(n === i)))
    }
    btn.onclick = () => {
      const wasClosed = options.hidden
      close()
      if (wasClosed) {
        options.hidden = false
        btn.setAttribute('aria-expanded', 'true')
        if (btn.matches(':focus-visible')) options.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus()
      }
    }
    buttons.forEach(
      (button, i) =>
        (button.onclick = () => {
          close()
          select(i)
          onSelect(i)
          btn.focus({ preventScroll: true })
        }),
    )
    options.onkeydown = (e) => {
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        buttons[(i + (e.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length].focus()
      }
      if (e.key === 'Escape') btn.focus()
    }
    select(0)
    return select
  }
  const setCamera = picker('camera', views, view)
  const setWeather = picker('weather', weathers, weather)
  $('.hint').innerHTML = svg('drag') + '<span>Drag to orbit</span><i></i><span>Scroll to zoom</span>'
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('.picker')) close()
  })
  function setHidden(hidden: boolean) {
    close()
    panel.hidden = hidden
    show.hidden = !panel.hidden || !matchMedia('(pointer:coarse)').matches
  }
  function toggleUI() {
    setHidden(!panel.hidden)
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close()
    if (e.key.toLowerCase() === 'h' && !e.repeat && !e.ctrlKey && !e.metaKey) toggleUI()
  })
  $('#hide').onclick = show.onclick = toggleUI
  show.innerHTML = svg('eye')
  full.innerHTML = svg('full')
  if (!document.fullscreenEnabled) full.hidden = true
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.onfullscreenchange = () => {
    full.innerHTML = svg(document.fullscreenElement ? 'normal' : 'full')
    full.ariaLabel = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
  }
  function setAudio(on: boolean) {
    audio.setAttribute('aria-pressed', String(on))
    audio.innerHTML =
      '<div class="waves">' + '<i></i>'.repeat(5) + '</div><span>Sound ' + (on ? 'On' : 'Off') + '</span>'
    audio.title = 'Lo-fi synth + station ambience'
  }
  setAudio(false)
  audio.onclick = async () => {
    setAudio(await sound.toggle())
  }
  call.onclick = () => {
    callTrain()
    report('Doors closing', 0)
  }
  let current = ''
  function report(state: string, seconds: number) {
    const text = state === 'Approaching' ? 'Arriving in ' + seconds + 's' : state || 'Call Next Train'
    if (current === text) return
    current = text
    call.disabled = !!state
    call.innerHTML = svg('train') + '<span>' + text + '</span>'
    $('#status').textContent = state
  }
  report('', 0)
  return { setCamera, setWeather, setAudio, setHidden, isHidden: () => panel.hidden, report }
}
