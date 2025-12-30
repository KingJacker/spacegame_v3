<script setup lang="ts">
import engine from '../../store/game';
import { ref, watch } from 'vue';

const { state, setThrust, toggleDrive, plotCourse, toggleAutopilot, toggleBraking } = engine;
const thrustInput = ref(state.navigation.thrust);

// Sync local input with store state (in case something else changes it)
watch(() => state.navigation.thrust, (newVal: number) => {
  thrustInput.value = newVal;
});

const onThrustChange = () => {
  setThrust(Number(thrustInput.value));
};

const getDistance = () => {
  if (!state.navigation.plottedPath) return '---';
  // Use plotted path coords directly
  const target = state.navigation.plottedPath;
  
  const dist = Math.sqrt(Math.pow(target.x - state.ship.position.x, 2) + Math.pow(target.y - state.ship.position.y, 2));
  return Math.floor(dist).toLocaleString() + ' km';
};

const getVelocity = () => {
   return Math.sqrt(Math.pow(state.ship.velocity.x, 2) + Math.pow(state.ship.velocity.y, 2));
}
</script>

<template>
  <div class="nav-module">
    <!-- Top Status -->
    <div class="nav-status">
      <div class="status-box">
        <span class="label">MAIN DRIVE</span>
        <div class="btn-group">
          <button 
            @click="toggleDrive"
            class="toggle-btn" 
            :class="state.navigation.driveStatus.toLowerCase()"
          >
            {{ state.navigation.driveStatus }}
          </button>
          <button 
            @click="toggleAutopilot"
            class="toggle-btn autopilot" 
            :class="{ active: state.navigation.autopilotActive }"
            :disabled="!state.navigation.plottedPath"
          >
            AUTO
          </button>
          <button 
            @click="toggleBraking"
            class="toggle-btn brake" 
            :class="{ active: state.navigation.brakingActive }"
          >
            BRAKE
          </button>
        </div>
      </div>
      
      <div class="status-box">
        <span class="label">VELOCITY</span>
        <span class="val">{{ getVelocity().toFixed(2) }} m/s</span>
      </div>
    </div>

    <!-- Thrust Control -->
    <div class="thrust-control">
       <div class="slider-container">
         <input 
            type="range" 
            min="0" 
            max="100" 
            v-model="thrustInput" 
            @input="onThrustChange"
            class="thrust-slider"
            :disabled="(!state.navigation.plottedPath && !state.navigation.brakingActive) || state.navigation.autopilotActive || state.navigation.brakingActive"
          >
          <div class="thrust-val">{{ thrustInput.toFixed(2) }}%</div>
       </div>
       <div class="slider-label">THRUST OUTPUT</div>
        <div v-if="state.navigation.autopilotActive" class="warning-text autopilot">AUTOPILOT ENGAGED</div>
        <div v-else-if="state.navigation.brakingActive" class="warning-text brake">EMERGENCY BRAKE ACTIVE</div>
        <div v-else-if="!state.navigation.plottedPath" class="warning-text">NO COURSE PLOTTED</div>
     </div>

    <!-- Navigation Computer -->
    <div class="nav-computer">
      <div class="target-info" v-if="state.navigation.selectedTarget">
         <div class="target-header">TARGET LOCKED</div>
         <div class="target-name">
           {{ state.navigation.selectedTarget.id 
              ? state.navigation.worldObjects.find(x => x.id === state.navigation.selectedTarget?.id)?.name 
              : `COORDS ${state.navigation.selectedTarget.x.toFixed(0)}:${state.navigation.selectedTarget.y.toFixed(0)}` 
           }}
         </div>
         <button @click="plotCourse" class="plot-btn">
           PLOT INTERCEPT COURSE
         </button>
      </div>
      <div class="no-target" v-else>
        NO TARGET SELECTED
      </div>

      <div class="trip-data">
        <div class="trip-row">
          <span>DISTANCE:</span>
          <span>{{ getDistance() }}</span>
        </div>
        <div class="trip-row">
          <span>ETA:</span>
          <span v-if="getVelocity() > 0 && state.navigation.plottedPath">
            {{ (parseInt(getDistance().replace(/,/g, '')) / getVelocity() / 60).toFixed(0) }} MIN
          </span>
          <span v-else>---</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nav-module {
  display: flex;
  flex-direction: column;
  height: 100%;
  font-family: 'VT323', monospace;
  gap: 15px;
}

.nav-status {
  display: flex;
  justify-content: space-between;
}
.status-box {
  display: flex;
  flex-direction: column;
}
.label { font-size: 0.9rem; opacity: 0.7; }
.val { font-size: 1.4rem; font-weight: bold; color: var(--retro-primary); }
.val { font-size: 1.2rem; color: var(--retro-primary); text-shadow: 0 0 5px var(--retro-primary); }

.btn-group { display: flex; gap: 5px; }
.toggle-btn {
  background: transparent;
  border: 1px solid #555;
  color: #fff;
  cursor: pointer;
  font-family: inherit;
  font-size: 1rem;
}
.toggle-btn.autopilot { background: rgba(0,0,0,0.5); border-color: #4caf50; color: #4caf50; }
.toggle-btn.autopilot.active { background: #4caf50; color: #000; box-shadow: 0 0 10px #4caf50; }
.toggle-btn.autopilot:disabled { opacity: 0.3; border-color: #555; color: #555; }
.toggle-btn.active { border-color: #4caf50; color: #4caf50; box-shadow: 0 0 5px #4caf50; }
.toggle-btn.inactive { border-color: #f44336; color: #f44336; }
.toggle-btn.brake { border-color: #f44336; color: #f44336; }
.toggle-btn.brake.active { background: #f44336; color: #000; box-shadow: 0 0 10px #f44336; }

/* Thrust Slider */
.thrust-control {
  border: 1px solid rgba(247, 81, 4, 0.3);
  padding: 10px;
  background: rgba(0,0,0,0.2);
}
.slider-container { display: flex; align-items: center; gap: 10px; }
.thrust-slider { flex-grow: 1; accent-color: var(--retro-primary); }
.thrust-val { min-width: 40px; text-align: right; }
.slider-label { text-align: center; font-size: 0.8rem; margin-top: 5px; opacity: 0.7; }
.warning-text { 
  color: #f44336; 
  text-align: center; 
  font-size: 0.8rem; 
  margin-top: 5px; 
  animation: blink 1s infinite;
}
.warning-text.brake { color: #f44336; }

/* Computer */
.nav-computer {
  flex-grow: 1;
  border-top: 2px dashed rgba(247, 81, 4, 0.4);
  padding-top: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.target-header { color: #f44336; font-weight: bold; animation: blink 1s infinite; }
.target-name { font-size: 1.2rem; margin: 5px 0; }
.plot-btn {
  width: 100%;
  padding: 10px;
  background: var(--retro-primary);
  border: none;
  font-family: inherit;
  font-weight: bold;
  cursor: pointer;
}
.plot-btn:hover { background: #fff; color: #000; }

.no-target { text-align: center; padding: 20px; opacity: 0.5; }

.trip-data { font-size: 1.1rem; }
.trip-row { display: flex; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.1); }

@keyframes blink { 50% { opacity: 0; } }
</style>
