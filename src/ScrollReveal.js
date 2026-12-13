import { useLayoutEffect, useRef } from 'react'

// Reveal only items that started below the fold. Keep the layout and scroll
// targets intact, including the horizontal position of the experience rail.
const targets = [
  '.metric',
  '.section-heading',
  '.bio',
  '.education',
  '.work-card',
  '.career-rail',
  '.rail-controls',
  '.record',
  '.activity-card',
  '.skill-groups > div',
  '.footer',
].join(',')

export function useScrollReveal(ready) {
  const seen = useRef(new WeakSet())
  useLayoutEffect(() => {
    if (!ready || !('IntersectionObserver' in window)) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return

    const pending = new Set()
    function show(node, delay = 0) {
      pending.delete(node)
      observer.unobserve(node)
      seen.current.add(node)
      node.removeAttribute('data-waiting')
      if (!reduced.matches && !node.matches(':focus-within')) {
        node.animate?.(
          [
            { opacity: 0, translate: '0 14px' },
            { opacity: 1, translate: '0 0' },
          ],
          {
            duration: 510,
            delay,
            easing: 'cubic-bezier(.2,.68,.24,1)',
            fill: 'backwards',
          },
        )
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        let n = 0
        for (const entry of entries) {
          if (entry.isIntersecting && pending.has(entry.target))
            show(entry.target, Math.min(n++, 3) * 52)
        }
      },
      { rootMargin: '0px 0px -16px' },
    )

    for (const node of document.querySelectorAll(targets)) {
      if (seen.current.has(node)) continue
      if (node.getBoundingClientRect().top < window.innerHeight) {
        seen.current.add(node)
        continue
      }
      pending.add(node)
      node.dataset.waiting = ''
      observer.observe(node)
    }

    function focus(event) {
      const item = event.target.closest('[data-waiting]')
      if (pending.has(item)) show(item)
    }
    function stop() {
      observer.disconnect()
      for (const node of pending) node.removeAttribute('data-waiting')
      pending.clear()
      document.removeEventListener('focusin', focus)
      reduced.removeEventListener('change', stop)
    }
    document.addEventListener('focusin', focus)
    reduced.addEventListener('change', stop)
    return stop
  }, [ready])
}
