<script setup lang="ts">
import engine from '../../store/game';

const { state } = engine;
const capacityPct = (state.cargo.used / state.cargo.capacity) * 100;
</script>

<template>
  <div class="cargo-module">
    <!-- Capacity Bar -->
    <div class="capacity-header">
      <div class="cap-info">
        <span>STORAGE CAPACITY</span>
        <span>{{ state.cargo.used }} / {{ state.cargo.capacity }} TONS</span>
      </div>
      <div class="cap-bar-bg">
        <div class="cap-bar-fill" :style="{ width: capacityPct + '%' }"></div>
      </div>
    </div>

    <!-- Inventory List -->
    <div class="inventory">
      <div class="inv-header">
        <span>ITEM</span>
        <span>TYPE</span>
        <span class="qty">QTY</span>
        <span class="actions">ACTIONS</span>
      </div>

      <div v-for="item in state.cargo.items" :key="item.id" class="inv-item">
        <div class="name">{{ item.name }}</div>
        <div class="type">{{ item.type }}</div>
        <div class="qty">{{ item.quantity }}</div>
        <div class="actions">
          <button class="action-btn">USE</button>
          <button class="action-btn danger">DUMP</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cargo-module {
  display: flex;
  flex-direction: column;
  height: 100%;
  font-family: 'VT323', monospace;
  gap: 15px;
}

.capacity-header {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.cap-info {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  opacity: 0.8;
}
.cap-bar-bg {
  height: 10px;
  background: rgba(255,255,255,0.1);
  border: 1px solid #555;
}
.cap-bar-fill {
  height: 100%;
  background: var(--retro-primary);
  box-shadow: 0 0 5px var(--retro-primary);
  transition: width 0.3s ease;
}

.inventory {
  flex-grow: 1;
  overflow-y: auto;
}
.inv-header {
  display: grid;
  grid-template-columns: 3fr 2fr 1fr 2fr;
  font-size: 0.9rem;
  opacity: 0.7;
  padding-bottom: 5px;
  border-bottom: 1px dashed rgba(247, 81, 4, 0.3);
  margin-bottom: 5px;
}

.inv-item {
  display: grid;
  grid-template-columns: 3fr 2fr 1fr 2fr;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}
.inv-item:hover { background: rgba(247, 81, 4, 0.05); }

.type { font-size: 0.8rem; opacity: 0.7; }

.action-btn {
  background: transparent;
  border: 1px solid var(--retro-primary);
  color: var(--retro-primary);
  font-family: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  margin-right: 5px;
}
.action-btn:hover { background: var(--retro-primary); color: #000; }
.action-btn.danger { border-color: #f44336; color: #f44336; }
.action-btn.danger:hover { background: #f44336; color: #fff; }
</style>
