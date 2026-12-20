const movie = document.querySelector('video')
const links = [...document.querySelectorAll('[data-start]')]
function restore() {
  const query = new URL(location.href).searchParams
  if (!query.has('t') && movie.currentTime === 0) return
  const t = Number(query.get('t'))
  if (Number.isFinite(t) && t >= 0 && t < 45) movie.currentTime = t
}
if (movie.readyState) restore()
else movie.addEventListener('loadedmetadata', restore, { once: true })
addEventListener('popstate', restore)
for (const link of links)
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    if (location.href !== link.href) history.pushState(null, '', link.href)
    movie.currentTime = Number(link.dataset.start)
    movie.scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    movie.play().catch(() => movie.focus())
  })
movie.addEventListener('timeupdate', () => {
  const active = links.findLast((l) => +l.dataset.start <= movie.currentTime)
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'time')
    else link.removeAttribute('aria-current')
  }
})
