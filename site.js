const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const nav = $('#navlinks'),
  menu = $('.hamburger')
function navOpen(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.querySelector('use').setAttribute('href', 'icons.svg#' + (open ? 'X' : 'Menu'))
}
menu.onclick = () => navOpen(!nav.classList.contains('open'))
nav.onclick = () => navOpen(false)
let timer
function message(str) {
  const toast = $('.toast')
  toast.textContent = str
  toast.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => toast.classList.remove('show'), 2350)
}
for (const btn of all('[data-copy]'))
  btn.addEventListener('click', async () => {
    const str = btn.dataset.copy || btn.querySelector('span').textContent.trim().replace(/\s+/g, ' ')
    try {
      await navigator.clipboard.writeText(str)
    } catch {
      const input = document.createElement('textarea')
      input.value = str
      input.style.cssText = 'position:fixed;top:0;left:-5000px'
      document.body.append(input)
      input.select()
      const ok = document.execCommand('copy')
      input.remove()
      btn.focus({ preventScroll: true })
      if (!ok) {
        window.prompt('请手动复制', str)
        return
      }
    }
    message(
      btn.classList.contains('prompt') ? '已复制需求，粘贴给你的 Agent 即可' : '命令已复制，粘贴到终端运行',
    )
    const icon = btn.querySelector('use')
    icon.setAttribute('href', 'icons.svg#Check')
    setTimeout(() => icon.setAttribute('href', 'icons.svg#Copy'), 1900)
  })
const stage = $('.stage'),
  view = $('.viewport'),
  palette = $('#palette'),
  panel = $('#theme-panel')
const small = window.matchMedia('(max-width:660px)'),
  motion = window.matchMedia('(prefers-reduced-motion:reduce)')
let selected = 0,
  zoom = 1,
  x = 0,
  y = 0,
  pan = false,
  gesture = null,
  suppress = false
const clamp = (v, min, max) => Math.min(Math.max(min, v), max)
function update(animated = false) {
  const phone = small.matches
  x = clamp(
    x,
    -(view.clientWidth + stage.offsetWidth * zoom) * 0.35,
    (view.clientWidth + stage.offsetWidth * zoom) * 0.35,
  )
  y = clamp(y, -view.clientHeight * 0.6, view.clientHeight * 0.6)
  const target = phone ? -selected * stage.offsetWidth * 1.1 : x
  stage.style.transition = animated && !motion.matches ? 'transform .35s cubic-bezier(.2,.8,.2,1)' : 'none'
  stage.style.transform =
    'translate(-50%,-50%) translate(' +
    target +
    'px,' +
    (phone ? 0 : y) +
    'px) scale(' +
    (phone ? 1 : zoom) +
    ')'
  $('#fit').textContent = Math.round(zoom * 100) + '%'
  $('#out').disabled = zoom <= 0.6
  $('#in').disabled = zoom >= 1.8
  $('.page-move span').textContent = selected + 1 + ' / 3'
  for (const el of all('[data-page]')) el.setAttribute('aria-pressed', String(+el.dataset.page === selected))
}
function pick(idx, center = false) {
  selected = (idx + 3) % 3
  if (center && !small.matches) {
    x = (1 - selected) * stage.offsetWidth * 0.355 * zoom - 0.05 * view.clientWidth
    y = view.clientHeight * 0.032
  }
  update(true)
}
for (const btn of all('[data-page]'))
  btn.onclick = () => {
    if (!suppress && (!pan || small.matches || btn.closest('.layers')))
      pick(+btn.dataset.page, btn.closest('.layers'))
  }
$('#previous').onclick = () => pick(selected - 1)
$('#next').onclick = () => pick(selected + 1)
for (const btn of all('.screen')) {
  btn.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    pick(selected + (e.key === 'ArrowLeft' ? -1 : 1))
    all('.screen')[selected].focus({ preventScroll: true })
  }
  btn.onfocus = () => {
    if (small.matches && !suppress) pick(+btn.dataset.page)
  }
}
function hand(on) {
  pan = on
  view.classList.toggle('panning', on)
  $('#select').setAttribute('aria-pressed', String(!on))
  $('#pan').setAttribute('aria-pressed', String(on))
}
$('#select').onclick = () => hand(false)
$('#pan').onclick = () => hand(true)
function size(delta) {
  const prev = zoom
  zoom = clamp(+(zoom + delta).toFixed(2), 0.6, 1.8)
  x *= zoom / prev
  y *= zoom / prev
  update(true)
}
$('#out').onclick = () => size(-0.2)
$('#in').onclick = () => size(0.2)
$('#fit').onclick = () => {
  x = y = 0
  zoom = 1
  update(true)
}
view.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.target.closest('.layers,.page-move,.demo-tools,#theme-panel')) return
  gesture = { from: e.clientX, top: e.clientY, x, y, id: e.pointerId, drag: false, selected }
})
view.addEventListener('pointermove', (e) => {
  if (!gesture || e.pointerId !== gesture.id) return
  const dx = e.clientX - gesture.from,
    dy = e.clientY - gesture.top
  if (!gesture.drag && Math.hypot(dx, dy) < 5) return
  if (!gesture.drag) {
    gesture.drag = true
    view.setPointerCapture(e.pointerId)
    view.style.cursor = 'grabbing'
  }
  if (!small.matches) {
    x = gesture.x + dx
    y = gesture.y + dy
    update()
  }
})
function end(e) {
  if (!gesture || e.pointerId !== gesture.id) return
  if (gesture.drag) {
    if (small.matches && e.type === 'pointerup' && Math.abs(e.clientX - gesture.from) > 30)
      pick(gesture.selected + Math.sign(gesture.from - e.clientX))
    suppress = true
    setTimeout(() => (suppress = false), 50)
  }
  view.style.cursor = ''
  gesture = null
}
view.addEventListener('pointerup', end)
view.addEventListener('pointercancel', end)
new ResizeObserver(() => update()).observe(view)
function colors(show) {
  palette.setAttribute('aria-expanded', String(show))
  panel.hidden = !show
}
palette.onclick = () => colors(panel.hidden)
function theme(key) {
  const suffix = key === 'berry' ? '-berry' : ''
  all('.screen img').forEach((img, i) => {
    img.src = 'media/' + ['home', 'route', 'kit'][i] + suffix + '.png'
  })
  for (const btn of all('[data-theme]')) btn.setAttribute('aria-pressed', String(btn.dataset.theme === key))
  colors(false)
}
for (const btn of all('[data-theme]'))
  btn.onclick = () => {
    theme(btn.dataset.theme)
    message('已切换示例 · ' + btn.textContent.trim())
    palette.focus({ preventScroll: true })
  }
$('#reset').onclick = () => {
  theme('grove')
  zoom = 1
  x = y = 0
  hand(false)
  pick(0)
  message('已还原示例')
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#palette,#theme-panel')) colors(false)
  if (!e.target.closest('.header')) navOpen(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!panel.hidden) palette.focus()
    colors(false)
    navOpen(false)
  }
})
const movie = $('#movie'),
  play = $('.movie-play')
movie.controls = false
function playFilm(start) {
  movie.controls = true
  play.hidden = true
  if (start != null) movie.currentTime = start
  movie.play().catch((err) => {
    if (err.name === 'AbortError') return
    message('请使用视频控件播放，或下载 MP4 查看')
  })
}
for (const btn of all('.play-demo'))
  btn.onclick = () => {
    $('.player').scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'center' })
    playFilm(0)
  }
play.onclick = () => playFilm(0)
for (const btn of all('.chapters button')) btn.onclick = () => playFilm(+btn.dataset.time)
movie.ontimeupdate = () => {
  const buttons = all('.chapters button')
  const active = buttons.findLast((b) => +b.dataset.time <= movie.currentTime)
  for (const btn of buttons) btn.classList.toggle('on', btn === active)
}
movie.onended = () => {
  movie.controls = false
  play.hidden = false
  movie.currentTime = 0
}
update()
