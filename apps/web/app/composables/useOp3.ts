/**
 * Download measurement with OP3, opt-in.
 *
 * When on, the next feed published puts the OP3 prefix in front of every
 * audio address: players pass through op3.dev, which counts the download and
 * redirects to the file. Off by default; the choice stays in this browser.
 */
const KEY = 'nostrpad:op3'

export function useOp3() {
  const enabled = useState('op3-enabled', () => false)
  onMounted(() => {
    enabled.value = localStorage.getItem(KEY) === 'on'
  })
  function set(on: boolean): void {
    enabled.value = on
    localStorage.setItem(KEY, on ? 'on' : 'off')
  }
  return { enabled, set }
}
