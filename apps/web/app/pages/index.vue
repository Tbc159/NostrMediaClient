<script setup lang="ts">
// An old address: the page lives at /all-posts now.
// Temporary: the public home takes this address in the next phase.
useRedirect('/all-posts')
</script>

<template>
  <MovedNotice to="/all-posts" />
</template>
