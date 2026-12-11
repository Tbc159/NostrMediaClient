/**
 * The «unlock your key» dialog, opened where the user is.
 *
 * `ask()` resolves true once the key is unlocked, false if the user closes the
 * dialog: the signature that was waiting goes on, or stops without losing
 * anything on the page.
 */
let resolver: ((ok: boolean) => void) | null = null

export function useUnlock() {
  const open = useState('unlock-open', () => false)

  function ask(): Promise<boolean> {
    resolver?.(false)
    open.value = true
    return new Promise((resolve) => {
      resolver = resolve
    })
  }
  function finish(ok: boolean): void {
    open.value = false
    resolver?.(ok)
    resolver = null
  }
  return { open, ask, finish }
}
