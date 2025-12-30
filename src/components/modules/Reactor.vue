<script setup lang="ts">
import { computed } from 'vue';
import engine from '../../store/game';

const { state } = engine;

// Helper for bar chart scaling
const powerUsage = computed(() => state.reactor.powerDraw);

// Bar heights
const getHeight = (val: number) => Math.min((val / 2000) * 100, 100) + '%'; 
</script>

<template>
  <div class="reactor-module">
    <!-- Top Stats -->
    <div class="reactor-stats">
      <div class="stat-group">
        <div class="label">STATUS</div>
        <div class="val" :class="state.reactor.status.toLowerCase()">
          {{ state.reactor.status }}
        </div>
      </div>
      <div class="stat-group">
        <div class="label">OUTPUT</div>
        <div class="val">{{ state.reactor.output }} MW</div>
      </div>
      <div class="stat-group">
        <div class="label">CORE TEMP</div>
        <div class="val" :class="{ warning: state.reactor.temperature > 600 }">
          {{ state.reactor.temperature.toFixed(0) }}°C
        </div>
      </div>
    </div>

    <!-- Fuel Pellets -->
    <div class="fuel-section">
      <div class="label">FUEL PELLETS ({{ state.reactor.fuelPellets }} REMAINING)</div>
      <div class="pellet-grid">
        <!-- Show active pellet being depleted -->
        <div class="pellet active">
           <div class="fill" :style="{ width: state.reactor.currentPelletIntegrity + '%' }"></div>
        </div>
        <!-- Show remaining pellets as static blocks -->
        <div 
          v-for="i in Math.min(state.reactor.fuelPellets, 19)" 
          :key="i"
          class="pellet static"
        ></div>
        <div v-if="state.reactor.fuelPellets > 20" class="more-pellets">+</div>
      </div>
    </div>

    <!-- Power Distribution Chart -->
    <div class="power-chart">
       <div class="label">POWER DISTRIBUTION</div>
       <div class="chart-container">
          
          <div class="bar-group">
            <div class="bar-track">
              <div class="bar-fill" :style="{ height: getHeight(powerUsage.lifeSupport) }"></div>
            </div>
            <span class="bar-label">LIFE</span>
          </div>

          <div class="bar-group">
            <div class="bar-track">
              <div class="bar-fill" :style="{ height: getHeight(powerUsage.coms) }"></div>
            </div>
            <span class="bar-label">COMS</span>
          </div>

          <div class="bar-group">
            <div class="bar-track">
              <div class="bar-fill" :style="{ height: getHeight(powerUsage.drive) }"></div>
            </div>
            <span class="bar-label">DRIVE</span>
          </div>

          <div class="bar-group">
            <div class="bar-track">
              <div class="bar-fill" :style="{ height: getHeight(powerUsage.weapons) }"></div>
            </div>
            <span class="bar-label">WPN</span>
          </div>
       </div>
    </div>
  </div>
</template>

<style scoped>
.reactor-module {
  display: flex;
  flex-direction: column;
  gap: 15px;
  height: 100%;
  font-family: 'VT323', monospace;
}

.label {
  color: var(--retro-primary);
  opacity: 0.7;
  font-size: 0.9rem;
  margin-bottom: 2px;
}

.val {
  font-size: 1.4rem;
  font-weight: bold;
}

.reactor-stats {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid rgba(247, 81, 4, 0.3);
  padding-bottom: 10px;
}

.active { color: var(--retro-primary); text-shadow: 0 0 5px var(--retro-primary); }
.inactive { color: #555; }
.failing { color: #f00; animation: blink 0.2s infinite; }
.warning { color: #ffeb3b; }

/* Fuel Pellets */
.fuel-section {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.pellet-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.pellet {
  height: 12px;
  width: 20px;
  background: rgba(247, 81, 4, 0.2);
  border: 1px solid var(--retro-primary);
}
.pellet.active .fill {
  background: var(--retro-primary);
  height: 100%;
  box-shadow: 0 0 8px var(--retro-primary);
}
.pellet.static {
  background: var(--retro-primary);
  opacity: 0.5;
}

/* Power Chart */
.power-chart {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
}
.chart-container {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  height: 100%;
  padding-top: 10px;
  border-top: 1px dashed rgba(247, 81, 4, 0.3);
}
.bar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  width: 15%;
}
.bar-track {
  flex-grow: 1;
  width: 100%;
  background: rgba(255, 255, 255, 0.05);
  position: relative;
  display: flex;
  align-items: flex-end; /* Fills from bottom */
}
.bar-fill {
  width: 100%;
  background: var(--retro-primary);
  transition: height 0.3s ease;
  min-height: 2px;
  box-shadow: 0 0 5px var(--retro-primary);
}
.bar-label {
  font-size: 0.8rem;
  margin-top: 4px;
}

@keyframes blink { 50% { opacity: 0; } }
</style>
