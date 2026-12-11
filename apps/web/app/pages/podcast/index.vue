<script setup lang="ts">
/**
 * /podcast opens the show. An old link to a draft (`/podcast?bozza=…`, from
 * before the section had tabs) lands on the new-episode form, query and all.
 */
const route = useRoute()
onMounted(() => {
  const toEpisode = route.query.bozza || route.query.da
  void navigateTo(
    { path: toEpisode ? '/podcast/episodes/new' : '/podcast/show', query: route.query },
    { replace: true },
  )
})
</script>

<template>
  <span />
</template>
