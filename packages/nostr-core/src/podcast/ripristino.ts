import type { PodcastEpisodeInput } from '../kinds/definitions/podcast.js'
import { senzaOp3 } from '../feed/build.js'
import type { EpisodioImportato } from './import.js'

/**
 * Putting an episode back from the feed that was published.
 *
 * When the relays have lost an episode, the published feed still has it — its
 * GUID, date, title, notes and the address of its file. A new kind 54 built
 * from that item keeps the GUID and the date, so the apps see the same
 * episode as before, not a new one. The file is not copied: it is the one the
 * feed already pointed to (behind the OP3 prefix, when there was one).
 *
 * @param markdownDaHtml turns the item's HTML notes into Markdown, as the
 *        import does; without it the plain description is used.
 */
export function inputDaVoceDelFeed(
  e: EpisodioImportato,
  markdownDaHtml?: (html: string) => string,
): PodcastEpisodeInput | null {
  if (!e.audio?.url || !e.guid) return null
  return {
    title: e.titolo,
    description: e.descrizione || e.titolo,
    content: e.contenutoHtml && markdownDaHtml ? markdownDaHtml(e.contenutoHtml) : '',
    audio: [{ url: senzaOp3(e.audio.url), ...(e.audio.mime ? { mime: e.audio.mime } : {}) }],
    ...(e.immagine ? { image: e.immagine } : {}),
    ...(e.durata ? { duration: e.durata } : {}),
    ...(e.explicit ? { contentWarning: '' } : {}),
    guidOriginale: e.guid,
    ...(e.publishedAt ? { publishedAt: e.publishedAt } : {}),
    ...(e.stagione ? { stagione: e.stagione } : {}),
    ...(e.numero ? { numero: e.numero } : {}),
    ...(e.tipoEpisodio ? { tipoEpisodio: e.tipoEpisodio } : {}),
    trascrizioni: e.trascrizioni,
    ...(e.capitoli ? { capitoli: e.capitoli } : {}),
    persone: e.persone,
    ...(e.valore ? { valore: e.valore } : {}),
  }
}
