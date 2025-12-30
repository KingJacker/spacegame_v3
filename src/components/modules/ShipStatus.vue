<script setup lang="ts">
import engine from '../../store/game';

// We just pull the data we need from the central store
const { state } = engine;
</script>

<template>
  <div class="ship-module">
    <div class="stat-line">
      <span class="label">HULL INTEGRITY</span>
      <span class="value" :class="{ critical: state.ship.hull < 20 }">
        {{ state.ship.hull.toFixed(1) }}%
      </span>
    </div>
    
    <div class="stat-line">
      <span class="label">REGISTRY</span>
      <span class="value">{{ state.ship.registryId }}</span>
    </div>

    <div class="stat-line">
      <span class="label">CLASS</span>
      <span class="value">{{ state.ship.faction }} Frigate</span>
    </div>
  </div>
</template>

<style scoped>
.ship-module {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stat-line {
  display: flex;
  justify-content: space-between;
  font-size: 1.2rem;
}

.label { opacity: 0.7; }
.value { font-weight: bold; }
.critical { color: #ff0000; text-shadow: 0 0 10px #ff0000; animation: blink 0.5s infinite; }

.bar-container {
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid var(--retro-primary);
}

.bar-fill {
  height: 100%;
  background: var(--retro-primary);
  box-shadow: 0 0 10px var(--retro-primary);
  transition: width 0.3s ease;
}

@keyframes blink {
  50% { opacity: 0.3; }
}
</style>
