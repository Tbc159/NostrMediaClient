<script setup lang="ts">
// An old address: the page lives at /profile now.
useRedirect('/profile')
</script>

<template>
  <MovedNotice to="/profile" />
</template>
