<script setup lang="ts">
import engine from '../../store/game';
const { state } = engine;
</script>

<template>
  <div class="comm-module">
    <div v-for="(log, index) in state.coms.logs" :key="index" class="log-entry">
      {{ log }}
    </div>
    <div class="cursor">_</div>
  </div>
</template>

<style scoped>
.comm-module {
  font-family: 'VT323', monospace;
  font-size: 1.1rem;
  display: flex;
  flex-direction: column;
}

.log-entry {
  margin-bottom: 4px;
  animation: typeIn 0.1s ease-out;
}

.cursor {
  animation: blink 1s step-end infinite;
}

@keyframes typeIn {
  from { opacity: 0; transform: translateX(-5px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes blink {
  50% { opacity: 0; }
}
</style>
