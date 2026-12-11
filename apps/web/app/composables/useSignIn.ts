/** The «Sign in» dialog's state, shared by every button that opens it. */
export function useSignIn() {
  const open = useState('sign-in-open', () => false)
  return {
    open,
    show: (): void => {
      open.value = true
    },
    close: (): void => {
      open.value = false
    },
  }
}
