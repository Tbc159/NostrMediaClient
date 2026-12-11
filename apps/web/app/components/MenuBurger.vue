<script setup lang="ts">
/**
 * The menu's hamburger. Open, the lines turn 90° and spread a little; when the
 * menu is also pinned in place (on a tablet), they keep their size and a closed
 * padlock appears under them, its shackle crossing the lines.
 */
defineProps<{ open: boolean; locked?: boolean }>()
</script>

<template>
  <svg
    class="burger"
    :class="{ open, lock: open && locked }"
    aria-hidden="true"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <g class="lines">
      <path class="b1" d="M4 6h16" />
      <path d="M4 12h16" />
      <path class="b3" d="M4 18h16" />
    </g>
    <g class="padlock" stroke="var(--link)">
      <path d="M3 20v-2a9 9 0 0 1 18 0v2" />
      <rect x="1.5" y="20" width="21" height="16" rx="2.5" />
      <path
        d="M12 24.2a2 2 0 0 1 1.1 3.67l.9 3.53h-4l.9-3.53A2 2 0 0 1 12 24.2z"
        fill="var(--link)"
        stroke="none"
      />
    </g>
  </svg>
</template>

<style scoped>
.burger {
  flex: none;
  overflow: visible;
}
.lines,
.padlock {
  transform-box: view-box;
  transform-origin: 12px 12px;
  transition:
    transform 0.28s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.2s;
}
path,
rect {
  vector-effect: non-scaling-stroke;
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}
.padlock {
  opacity: 0;
  transform: translateY(3px);
}
.open .lines {
  transform: rotate(90deg);
}
.open .b1 {
  transform: translateY(-1.5px);
}
.open .b3 {
  transform: translateY(1.5px);
}
.lock .lines {
  transform: translateY(-9.5px) rotate(90deg);
}
.lock .b1,
.lock .b3 {
  transform: none;
}
.lock .padlock {
  opacity: 1;
  transform: translateY(-6.5px);
  transition-delay: 0.08s;
}
@media (prefers-reduced-motion: reduce) {
  .lines,
  .padlock,
  path,
  rect {
    transition: none;
  }
}
</style>
