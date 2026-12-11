/**
 * Short-post drafts, in this browser.
 *
 * A note is short and public: its drafts do not need the encrypted relay
 * drafts that articles have (NIP-37), only to survive a reload. They are kept
 * per key, so switching identity does not mix two people's drafts.
 */
export interface NoteDraft {
  id: string
  content: string
  hashtags: string
  savedAt: number
}

const KEY = 'nostrpad:note-drafts'

function readAll(): Record<string, NoteDraft[]> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, NoteDraft[]>
  } catch {
    return {}
  }
}

export function useNoteDrafts() {
  const identita = useIdentity()
  const drafts = ref<NoteDraft[]>([])

  const load = (): void => {
    drafts.value = identita.pubkey ? (readAll()[identita.pubkey] ?? []) : []
  }
  const write = (next: NoteDraft[]): void => {
    if (!identita.pubkey) return
    const all = readAll()
    all[identita.pubkey] = next
    try {
      localStorage.setItem(KEY, JSON.stringify(all))
    } catch {
      // Storage full or denied: the draft stays on screen for this session.
    }
    drafts.value = next
  }

  /** Saves a new draft, or updates the one being edited; the newest comes first. */
  function save(content: string, hashtags: string, id?: string): string {
    const draft: NoteDraft = {
      id: id ?? crypto.randomUUID(),
      content,
      hashtags,
      savedAt: Date.now(),
    }
    write([draft, ...drafts.value.filter((d) => d.id !== draft.id)])
    return draft.id
  }
  function remove(id: string): void {
    write(drafts.value.filter((d) => d.id !== id))
  }

  onMounted(load)
  watch(() => identita.pubkey, load)
  return { drafts, save, remove }
}
