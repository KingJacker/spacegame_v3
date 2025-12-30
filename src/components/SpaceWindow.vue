<script setup lang="ts">
// Props for the title
defineProps<{
  title: string;
}>();
</script>

<template>
  <div class="space-window">
    <div class="window-header">
      <div class="header-dots">
        <span class="dot red"></span>
        <span class="dot yellow"></span>
        <span class="dot green"></span>
      </div>
      <div class="title">{{ title }}</div>
    </div>
    <div class="window-content">
      <!-- The <slot /> tag is where the parent's content will be injected -->
      <slot />
    </div>
  </div>
</template>

<style scoped>
.space-window {
  display: flex;
  flex-direction: column;
  background: rgba(20, 5, 0, 0.4);
  border: 2px solid var(--retro-primary);
  box-shadow: inset 0 0 15px rgba(247, 81, 4, 0.2), var(--retro-glow);
  position: relative;
  height: 100%;
  overflow: hidden;
}

/* Bracket corners for that retro look */
.space-window::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border: 1px solid rgba(247, 81, 4, 0.3);
  pointer-events: none;
}

.window-header {
  background: var(--retro-primary);
  padding: 4px 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title {
  font-size: 1.2rem;
  font-weight: bold;
  color: var(--retro-dark);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* Hide the dots for a more utilitarian look */
.header-dots {
  display: none;
}

.window-content {
  flex-grow: 1;
  padding: 1rem;
  color: var(--retro-primary);
  font-size: 1.3rem;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--retro-primary) transparent;
}

.window-content::-webkit-scrollbar {
  width: 6px;
}

.window-content::-webkit-scrollbar-thumb {
  background: var(--retro-primary);
}
</style>
