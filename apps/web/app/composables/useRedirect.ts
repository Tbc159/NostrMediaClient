/**
 * A route that moved: the old address sends the browser to the new one.
 *
 * It runs in the browser, not as a server rule: on GitHub Pages there is no
 * server, and a redirect declared in `routeRules` would never fire. The query
 * and the hash travel along, so old links that carried parameters — an
 * article to edit, an author to declare — still land where they meant to.
 */
export function useRedirect(to: string): void {
  const route = useRoute()
  onMounted(() => {
    void navigateTo({ path: to, query: route.query, hash: route.hash }, { replace: true })
  })
}
