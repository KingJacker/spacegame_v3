<script setup lang="ts">
import engine from '../../store/game';
const { state, fireWeapon } = engine;
</script>

<template>
  <div class="weapons-module">
    <div class="header">
      <span>SYSTEM</span>
      <span>AMMO</span>
      <span>STATUS</span>
    </div>

    <div v-for="wpn in state.weapons.list" :key="wpn.id" class="weapon-row">
      <div class="wpn-info">
        <div class="wpn-name">{{ wpn.name }}</div>
        <div class="heat-meter">
          <div class="label">HEAT: {{ wpn.temperature.toFixed(0) }}°C</div>
          <div class="heat-bar-bg">
            <div class="heat-bar-fill" :style="{ width: wpn.temperature + '%', background: wpn.temperature > 80 ? '#f00' : '#ff9800' }"></div>
          </div>
        </div>
      </div>
      
      <div class="wpn-ammo">
        <div v-if="wpn.maxAmmo > 0">
           <div class="label">AMMO</div>
           {{ wpn.ammo }} / {{ wpn.maxAmmo }}
           <div class="ammo-bar">
             <div class="ammo-fill" :style="{ width: (wpn.ammo / wpn.maxAmmo) * 100 + '%' }"></div>
           </div>
        </div>
        <div v-else>INFINITE</div>
      </div>

      <div class="wpn-controls">
         <span class="wpn-status" :class="wpn.status.toLowerCase()">
           {{ wpn.status }}
         </span>
         <button 
           @click="fireWeapon(wpn.id)"
           class="fire-btn"
           :disabled="wpn.status !== 'READY' || wpn.ammo <= 0"
         >
           FIRE
         </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.weapons-module {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-family: 'VT323', monospace;
}

.header {
  display: grid;
  grid-template-columns: 3fr 2fr 2fr;
  font-size: 0.9rem;
  opacity: 0.7;
  border-bottom: 1px dashed rgba(247, 81, 4, 0.3);
  padding-bottom: 5px;
}

.weapon-row {
  display: grid;
  grid-template-columns: 3fr 2fr 2fr;
  align-items: center;
  padding: 8px;
  background: rgba(255, 0, 0, 0.05); /* Subtle red tint for weapons */
  border: 1px solid rgba(255, 0, 0, 0.2);
  gap: 10px;
}

.wpn-info { display: flex; flex-direction: column; gap: 5px; }
.wpn-name { font-size: 1.1rem; font-weight: bold; }

.label { font-size: 0.7rem; opacity: 0.6; }

.heat-bar-bg, .ammo-bar {
  height: 4px;
  background: rgba(0,0,0,0.5);
  margin-top: 2px;
  width: 90%;
}
.heat-bar-fill { height: 100%; transition: width 0.3s; }
.ammo-fill { background: #f44336; height: 100%; }

.wpn-controls { display: flex; flex-direction: column; align-items: center; gap: 5px; }
.wpn-status { font-weight: bold; font-size: 0.9rem; }
.wpn-status.ready { color: #4caf50; }
.wpn-status.charging { color: #ffeb3b; }
.wpn-status.overheated { color: #f44336; animation: blink 0.5s infinite; }
.wpn-status.empty { color: #555; }

.fire-btn {
  width: 100%;
  background: #f44336;
  border: none;
  color: #fff;
  font-family: inherit;
  font-weight: bold;
  cursor: pointer;
  padding: 4px;
}
.fire-btn:hover:not(:disabled) { background: #fff; color: #f44336; }
.fire-btn:disabled { opacity: 0.3; cursor: not-allowed; }

@keyframes blink { 50% { opacity: 0; } }
</style>
