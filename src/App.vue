<script setup lang="ts">
import DashboardLayout from './components/DashboardLayout.vue'
</script>

<template>
  <div class="app-container">

    <main>
      <DashboardLayout />
    </main>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');

:root {
  --retro-primary: #ff8b0f;
  --retro-dark: #0a0a0a;
  --retro-glow: 0 0 10px rgba(247, 81, 4, 0.5);
}

body {
  background-color: var(--retro-dark);
  margin: 0;
  overflow: hidden;
}
</style>

<style scoped>
.app-container {
  height: 100vh;
  width: 100vw;
  background-color: var(--retro-dark);
  color: var(--retro-primary);
  font-family: 'VT323', monospace;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* CRT Scanline Effect */
.app-container::before {
  content: " ";
  display: block;
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  right: 0;
  background: linear-gradient(
      rgba(18, 16, 16, 0) 50%,
      rgba(0, 0, 0, 0.25) 50%
    ),
    linear-gradient(
      90deg,
      rgba(255, 0, 0, 0.06),
      rgba(0, 255, 0, 0.02),
      rgba(0, 0, 160, 0.06)
    );
  z-index: 10;
  background-size: 100% 4px, 3px 100%;
  pointer-events: none;
}



main {
  flex-grow: 1;
  padding: 10px;
  z-index: 1;
}
</style>
