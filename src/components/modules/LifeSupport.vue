<script setup lang="ts">
import engine from '../../store/game';

const { state, toggleSuit } = engine;

const getHealthColor = (val: number) => {
  if (val > 80) return '#4caf50'; // Green
  if (val > 40) return '#ffeb3b'; // Yellow
  return '#f44336'; // Red
};
</script>

<template>
  <div class="life-module">
    <!-- Environment Stats -->
    <div class="env-stats">
      <div class="stat-box">
        <div class="label">O2 LEVEL</div>
        <div class="val">{{ state.lifeSupport.o2Level.toFixed(1) }}%</div>
      </div>
      <div class="stat-box">
        <div class="label">PRESSURE</div>
        <div class="val">{{ state.lifeSupport.pressure.toFixed(1) }} kpa</div>
      </div>
      <div class="stat-box">
        <div class="label">TEMP</div>
        <div class="val">{{ state.lifeSupport.temperature.toFixed(1) }}°C</div>
      </div>
      <div class="stat-box">
        <div class="label">G-FORCE</div>
        <div class="val" :class="{ warning: state.ship.gForce > 9 }">
          {{ state.ship.gForce.toFixed(1) }} G
        </div>
      </div>
    </div>

    <div class="divider"></div>

    <!-- Crew Roster -->
    <div class="crew-list">
      <div class="crew-header">
        <span>NAME</span>
        <span>VITALS</span>
        <span>SUIT STATUS</span>
      </div>

      <div v-for="member in state.lifeSupport.crew" :key="member.id" class="crew-card">
        <div class="name">{{ member.name }}</div>
        
        <div class="vitals-bar">
          <div class="bar-bg">
            <div 
              class="bar-fill" 
              :style="{ width: member.vitals + '%', background: getHealthColor(member.vitals) }"
            ></div>
          </div>
          <span class="vitals-text">{{ member.vitals.toFixed(0)}}%</span>
        </div>

        <div class="suit-control">
          <button 
            @click="toggleSuit(member.id)"
            class="suit-btn"
            :class="{ active: member.isSuited }"
          >
            {{ member.isSuited ? 'SUITED' : 'NO SUIT' }}
          </button>
          <span v-if="member.isSuited" class="suit-pressure">{{ member.suitPressure }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.life-module {
  display: flex;
  flex-direction: column;
  height: 100%;
  font-family: 'VT323', monospace;
  gap: 15px;
}

.env-stats {
  display: flex;
  justify-content: space-between;
  text-align: center;
}
.stat-box { flex: 1; }
.label { opacity: 0.7; font-size: 0.9rem; }
.val { font-size: 1.2rem; font-weight: bold; color: var(--retro-primary); }

.status.active { color: #4caf50; }
.status.failing { color: #f44336; animation: blink 1s infinite; }

.divider {
  height: 1px;
  background: rgba(247, 81, 4, 0.3);
  width: 100%;
}

.crew-list {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}
.crew-header {
  display: grid;
  grid-template-columns: 2fr 2fr 1.5fr;
  font-size: 0.9rem;
  opacity: 0.7;
  padding-bottom: 5px;
  border-bottom: 1px dashed rgba(247, 81, 4, 0.3);
}

.crew-card {
  display: grid;
  grid-template-columns: 2fr 2fr 1.5fr;
  align-items: center;
  background: rgba(255,255,255,0.03);
  padding: 5px;
}
.name { font-size: 1.1rem; }

.vitals-bar { display: flex; align-items: center; gap: 8px; }
.bar-bg { flex-grow: 1; height: 6px; background: rgba(255,255,255,0.1); }
.bar-fill { height: 100%; transition: width 0.3s; }

.suit-control { display: flex; align-items: center; gap: 5px; }
.suit-btn {
  background: transparent;
  border: 1px solid #555;
  color: #888;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.9rem;
  padding: 2px 6px;
}
.suit-btn.active {
  border-color: var(--retro-primary);
  color: var(--retro-primary);
  background: rgba(247, 81, 4, 0.1);
}
.suit-pressure { font-size: 0.8rem; color: #4caf50; }

@keyframes blink { 50% { opacity: 0.5; } }
</style>
