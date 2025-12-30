<script setup lang="ts">
import SpaceWindow from './SpaceWindow.vue';
import ShipStatus from './modules/ShipStatus.vue';
import Communication from './modules/Communication.vue';
import Reactor from './modules/Reactor.vue';
import LifeSupport from './modules/LifeSupport.vue';
import Cargo from './modules/Cargo.vue';
import Weapons from './modules/Weapons.vue';
import Navigation from './modules/Navigation.vue';
import SensorsMap from './modules/SensorsMap.vue';
</script>

<template>
  <div class="dashboard-grid">
    <SpaceWindow title="COMMUNICATION" class="communication">
      <Communication />
    </SpaceWindow>

    <SpaceWindow title="SHIP STATUS" class="ship">
      <ShipStatus />
    </SpaceWindow>

    <SpaceWindow title="LIFE SUPPORT" class="life-support">
      <LifeSupport />
    </SpaceWindow>

    <SpaceWindow title="SENSORS / MAP" class="map">
      <SensorsMap />
    </SpaceWindow>

    <SpaceWindow title="NAVIGATION" class="navigation">
      <Navigation />
    </SpaceWindow>

    <SpaceWindow title="REACTOR" class="reactor">
      <Reactor />
    </SpaceWindow>  

    <SpaceWindow title="CARGO" class="cargo">
      <Cargo />
    </SpaceWindow>

    <SpaceWindow title="WEAPONS" class="weapons">
      <Weapons />
    </SpaceWindow>

  </div>
</template>

<style scoped>
.dashboard-grid {
  display: grid;
  /* 3 columns, 4 rows */
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-rows: 0.6fr 1fr 1fr 1.4fr;
  gap: 15px;
  height: calc(100vh - 20px); /* 100% height minus some padding */
  width: 100%;
  box-sizing: border-box;
}

/* Grid Areas: row-start / col-start / row-end / col-end */
.communication { grid-area: 1 / 1 / 3 / 2; }
.life-support { grid-area: 3 / 1 / 5 / 2; }

.ship { grid-area: 1 / 2 / 2 / 3; }
.map { grid-area: 2 / 2 / 4 / 3; }
.navigation { grid-area: 4 / 2 / 5 / 3; }

.reactor { grid-area: 1 / 3 / 3 / 4; }
.weapons { grid-area: 3 / 3 / 4 / 4; }
.cargo { grid-area: 4 / 3 / 5 / 4; }


.terminal-text {
  font-family: 'VT323', monospace;
  line-height: 1.2;
}

.blink-cursor {
  display: inline-block;
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  50% { opacity: 0; }
}

.stats-grid {
  display: flex;
  justify-content: space-around;
  font-weight: bold;
}

.map-placeholder {
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--retro-primary);
}

.radar-circle {
  width: 100px;
  height: 100px;
  border: 2px solid var(--retro-primary);
  border-radius: 50%;
  position: absolute;
}

.scanner-line {
  width: 50%;
  height: 2px;
  background: var(--retro-primary);
  position: absolute;
  top: 50%;
  left: 50%;
  transform-origin: left;
  animation: rotate 4s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.centered {
  position: relative;
  z-index: 1;
  background: var(--retro-dark);
  padding: 2px 5px;
}

/* Response for small screens */
@media (max-width: 800px) {
  .dashboard-grid {
    display: flex;
    flex-direction: column;
    height: auto;
    overflow-y: auto;
  }
  .dashboard-grid > * {
    min-height: 200px;
    margin-bottom: 10px;
  }
}
</style>
