/**
 * The «Sign in» dialog's state, shared by every button that opens it.
 *
 * `enter()` is the way in from the public pages: whoever is signed in already
 * goes straight to the app; whoever is not gets the dialog, and lands in the
 * app once signed in. `show()` only opens the dialog, and the page that asked
 * decides what happens next (the welcome guide moves on to its next step).
 */
export function useSignIn() {
  const open = useState('sign-in-open', () => false)
  const after = useState<string | null>('sign-in-after', () => null)
  const identita = useIdentity()

  function show(): void {
    after.value = null
    open.value = true
  }
  function close(): void {
    open.value = false
    after.value = null
  }
  function enter(to = '/all-posts'): void {
    if (identita.autenticato) {
      void navigateTo(to)
      return
    }
    after.value = to
    open.value = true
  }
  /** Signed in from the dialog: on to where `enter()` was going, if anywhere. */
  function done(): void {
    const to = after.value
    close()
    if (to) void navigateTo(to)
  }

  return { open, show, close, enter, done }
}
