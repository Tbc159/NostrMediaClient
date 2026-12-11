export type NavMode = 'phone' | 'tablet' | 'desktop'

/**
 * Which of the three menus the screen gets.
 *
 * - phone (up to 760 px): a dropdown under the header that pushes the page down;
 * - tablet: an icon rail inside the layout, widened by the hamburger. Touch
 *   screens up to 1400 px count as tablets in both orientations, and so does
 *   any window narrower than 1024 px;
 * - desktop: the same rail, plus the hover that shows one item whole.
 */
export function navModeFor(width: number, touch: boolean): NavMode {
  if (width <= 760) return 'phone'
  if (width < 1024 || (touch && width <= 1400)) return 'tablet'
  return 'desktop'
}

export function useNavMode() {
  const mode = useState<NavMode>('nav-mode', () => 'desktop')
  if (import.meta.client) {
    const touch = matchMedia('(hover: none) and (pointer: coarse)')
    const update = (): void => {
      mode.value = navModeFor(innerWidth, touch.matches)
    }
    onMounted(() => {
      update()
      addEventListener('resize', update)
      touch.addEventListener('change', update)
    })
    onBeforeUnmount(() => {
      removeEventListener('resize', update)
      touch.removeEventListener('change', update)
    })
  }
  return mode
}
