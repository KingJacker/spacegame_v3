<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import engine from '../../store/game';

const { state, scan, setSelection } = engine;
const canvasRef = ref<HTMLCanvasElement | null>(null);

// Map Transformation State
const zoom = ref(1.0);
const offset = ref({ x: 0, y: 0 });
const isDragging = ref(false);
const lastMousePos = ref({ x: 0, y: 0 });
const dragStart = ref({ x: 0, y: 0 });

const currentScale = computed(() => 0.1 * zoom.value);

// Show Recenter Button if ship is too far from view
const isShipOut = computed(() => {
  const canvas = canvasRef.value;
  if (!canvas) return false;
  const centerX = (canvas.width / 2) + offset.value.x;
  const centerY = (canvas.height / 2) + offset.value.y;
  return centerX < 0 || centerX > canvas.width || centerY < 0 || centerY > canvas.height;
});

const recenter = () => {
  offset.value = { x: 0, y: 0 };
  zoom.value = 1.0;
};

// --- Keyboard Logic ---
const { rotateShip } = engine;
const handleKeyDown = (e: KeyboardEvent) => {
  if (state.navigation.autopilotActive) return;
  
  if (e.key === 'a' || e.key === 'ArrowLeft') rotateShip(-5);
  if (e.key === 'd' || e.key === 'ArrowRight') rotateShip(5);
};

// Draw Loop
let animationFrameId: number;

const draw = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  
  // Apply Zoom/Offset to Coordinate System
  const centerX = (width / 2) + offset.value.x;
  const centerY = (height / 2) + offset.value.y;
  const scale = currentScale.value;
  const zVal = zoom.value;

  // Clear
  ctx.clearRect(0, 0, width, height);

  // Draw Grid
  ctx.strokeStyle = 'rgba(247, 81, 4, 0.1)';
  ctx.lineWidth = 1;
  const checkSize = 50 * zVal;
  const offsetX = (state.ship.position.x * scale + centerX) % checkSize;
  const offsetY = (state.ship.position.y * scale + centerY) % checkSize;

  for (let x = offsetX; x < width; x += checkSize) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = offsetY; y < height; y += checkSize) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }

  // Draw World Objects
  state.navigation.worldObjects.forEach(obj => {
    const relX = (obj.position.x - state.ship.position.x) * scale;
    const relY = (obj.position.y - state.ship.position.y) * scale;
    const screenX = centerX + relX;
    const screenY = centerY + relY;

    if (screenX > -50 && screenX < width + 50 && screenY > -50 && screenY < height + 50) {
      const isSelected = state.navigation.selectedTarget?.id === obj.id;
      ctx.fillStyle = isSelected ? '#fff' : (obj.type === 'PLANET' ? '#42a5f5' : (obj.type === 'STATION' ? '#ab47bc' : '#4caf50'));
      ctx.beginPath();
      ctx.arc(screenX, screenY, Math.max(3, obj.signature / 20) * zVal, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(247, 81, 4, 0.8)';
      ctx.font = `${Math.max(8, 10 * zVal)}px VT323`;
      ctx.fillText(obj.name, screenX + 10 * zVal, screenY);
      
      if (isSelected) {
        ctx.strokeStyle = '#fff';
        ctx.beginPath();
        ctx.arc(screenX, screenY, 15 * zVal, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(screenX, screenY); ctx.stroke();
      }
    }
  });

  // Draw Arbitrary Waypoint
  if (state.navigation.selectedTarget && !state.navigation.selectedTarget.id) {
     const t = state.navigation.selectedTarget;
     const relX = (t.x - state.ship.position.x) * scale;
     const relY = (t.y - state.ship.position.y) * scale;
     const screenX = centerX + relX;
     const screenY = centerY + relY;
     
     ctx.strokeStyle = '#ffeb3b';
     ctx.setLineDash([5, 5]);
     ctx.beginPath(); ctx.arc(screenX, screenY, 10 * zVal, 0, Math.PI * 2); ctx.stroke();
     ctx.setLineDash([]);
     
     ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
     ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(screenX, screenY); ctx.stroke();
     
     ctx.fillStyle = '#ffeb3b';
     ctx.font = `${Math.max(8, 10 * zVal)}px VT323`;
     ctx.fillText(`COORDS ${t.x.toFixed(0)}:${t.y.toFixed(0)}`, screenX + 10 * zVal, screenY);
  }
  
  // Draw Predicted Trajectory (Curved Plot)
  if (state.navigation.plottedPath && state.navigation.driveStatus === 'ACTIVE') {
      let simX = state.ship.position.x;
      let simY = state.ship.position.y;
      let simVx = state.ship.velocity.x;
      let simVy = state.ship.velocity.y;
      let simH = state.ship.heading;
      
      const target = state.navigation.plottedPath;

      // Draw Path in two segments: Acceleration (Solid) and Braking (Dashed/Dimmed)
      ctx.lineWidth = 1.5;
      
      // Initial Label for the whole path
    //   ctx.fillStyle = '#4caf50';
    //   ctx.font = '10px VT323';
    //   ctx.fillText('ACCELERATION BURN', centerX + 15, centerY - 15);

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);

      let phase: 'ACCEL' | 'BRAKE' = 'ACCEL';
      
      // Use locked trajectory data if available
      const flipPoint = state.navigation.lockedTrajectory?.flipPoint || null;
      const flipV = state.navigation.lockedTrajectory?.flipV || null;
      const flipA = state.navigation.lockedTrajectory?.flipA || null;
      const startA = state.navigation.lockedTrajectory?.startA || null;
      
      const maxFrames = 1500;

      // Predict 1500 frames
      for (let i = 0; i < maxFrames; i++) {
        const relPX = target.x - simX;
        const relPY = target.y - simY;
        const dist = Math.sqrt(relPX**2 + relPY**2);
        const speed = Math.sqrt(simVx**2 + simVy**2);
        
        const aMax = 0.33; // 10G limit (10 / 30 = 0.33)
        const dt = 1.0;
        const tBuffer = 1.5;

        // Guidance Logic
        const tMinBrake = speed / aMax;
        const tNeededForDist = Math.sqrt(2 * dist / aMax);
        let tRem = Math.max(tMinBrake, tNeededForDist) * tBuffer;
        tRem = Math.max(tRem, dt * 2);

        const axGuidance = (2 * relPX - 2 * simVx * tRem) / (tRem ** 2);
        const ayGuidance = (2 * relPY - 2 * simVy * tRem) / (tRem ** 2);
        const magA = Math.sqrt(axGuidance ** 2 + ayGuidance ** 2);

        // Check if we've passed the locked flip point
        if (flipPoint && phase === 'ACCEL') {
            const distToFlip = Math.sqrt((simX - flipPoint.x)**2 + (simY - flipPoint.y)**2);
            if (distToFlip < 10) { // Very close to flip point
                phase = 'BRAKE';
                
                // Stroke green line up to the flip point
                const flipScrX = centerX + (flipPoint.x - state.ship.position.x) * scale;
                const flipScrY = centerY + (flipPoint.y - state.ship.position.y) * scale;
                ctx.lineTo(flipScrX, flipScrY);
                ctx.strokeStyle = '#4caf50';
                ctx.setLineDash([]);
                ctx.stroke();
                
                // Start orange line from the flip point
                ctx.beginPath();
                ctx.moveTo(flipScrX, flipScrY);
            }
        }

        // Apply simulated physics
        if (state.navigation.autopilotActive) {
            const requestedA = Math.min(magA, aMax);
            const targetH = Math.atan2(ayGuidance, axGuidance) * (180 / Math.PI);
            
            let diff = targetH - simH;
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;

            const turnRate = Math.min(4, 20 / Math.max(1, speed));
            simH += Math.abs(diff) < turnRate ? diff : Math.sign(diff) * turnRate;

            if (Math.abs(diff) < 5) {
                const rad = simH * (Math.PI / 180);
                simVx += Math.cos(rad) * requestedA;
                simVy += Math.sin(rad) * requestedA;
            }
        } else if (state.navigation.thrust > 0) {
            const thrustPower = (state.navigation.thrust / 100) * 0.4;
            const rad = simH * (Math.PI / 180);
            simVx += Math.cos(rad) * thrustPower;
            simVy += Math.sin(rad) * thrustPower;
        }

        simX += simVx;
        simY += simVy;

        const scrX = centerX + (simX - state.ship.position.x) * scale;
        const scrY = centerY + (simY - state.ship.position.y) * scale;
        ctx.lineTo(scrX, scrY);
        
        if (dist < 30 && speed < 0.2) {
          break;
        }
      }
      
      // Determine final phase for coloring
      // If we have a locked flip point and ship has passed it, force BRAKE phase
      let finalPhase = phase;
      if (flipPoint) {
        const shipToTarget = Math.sqrt(
          (state.ship.position.x - target.x)**2 + 
          (state.ship.position.y - target.y)**2
        );
        const flipToTarget = Math.sqrt(
          (flipPoint.x - target.x)**2 + 
          (flipPoint.y - target.y)**2
        );
        const hasPassedFlip = shipToTarget < flipToTarget;
        if (hasPassedFlip) {
          finalPhase = 'BRAKE';
        }
      }
      
      // Final Stroke
      if (finalPhase === 'ACCEL') {
          ctx.strokeStyle = '#4caf50';
          ctx.setLineDash([]);
      } else {
          ctx.strokeStyle = '#ff9800';
          ctx.setLineDash([4, 4]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      


      // Draw Start Acceleration Arrow
      if (startA) {
        //   drawArrow(centerX, centerY, startA.x * 500 * zVal, startA.y * 500 * zVal, '#4caf50', 'A1');
      }

      // Draw Flip Marker & Arrows (only if not passed yet)
      if (flipPoint && flipV && flipA) {
         // Check if ship has passed the flip point
         const shipToTarget = Math.sqrt(
           (state.ship.position.x - target.x)**2 + 
           (state.ship.position.y - target.y)**2
         );
         const flipToTarget = Math.sqrt(
           (flipPoint.x - target.x)**2 + 
           (flipPoint.y - target.y)**2
         );
         
         // Only show if ship is still before the flip point (ship is farther from target than flip point is)
         const hasPassedFlip = shipToTarget < flipToTarget;
         
         if (!hasPassedFlip) {
          const fx = centerX + (flipPoint.x - state.ship.position.x) * scale;
          const fy = centerY + (flipPoint.y - state.ship.position.y) * scale;
          
          // Flip Dot
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(fx, fy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1;
          ctx.stroke();

        //   ctx.fillStyle = '#fff';
        //   ctx.font = 'bold 12px VT323';
        //   ctx.fillText('FLIP POINT', fx + 20, fy + 20);

          // Flip Velocity Arrow
          // drawArrow(fx, fy, flipV.x * 2.5 * zVal, flipV.y * 2.5 * zVal, '#fff', 'V_FLIP');
          
          // Flip Accel Arrow (A2)
          // drawArrow(fx, fy, flipA.x * 500 * zVal, flipA.y * 500 * zVal, '#ff9800', 'A2');
         }
      }
  }

  // Draw Ship (Dynamic Position based on offset) - ALWAYS LAST FOR VISIBILITY
  ctx.save();
  ctx.translate(centerX, centerY);
  
  // Velocity Vector (Blue Arrow)
  if (state.ship.velocity.x !== 0 || state.ship.velocity.y !== 0) {
      const vx = state.ship.velocity.x * 2 * zVal;
      const vy = state.ship.velocity.y * 2 * zVal;
      const mag = Math.sqrt(vx * vx + vy * vy);
      
      if (mag >= 2) {
        ctx.strokeStyle = '#42a5f5';
        ctx.fillStyle = '#42a5f5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(vx, vy);
        ctx.stroke();
        
        // Arrowhead
        const angle = Math.atan2(vy, vx);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx - 10 * Math.cos(angle - Math.PI / 6), vy - 10 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(vx - 10 * Math.cos(angle + Math.PI / 6), vy - 10 * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
  }



  ctx.rotate((state.ship.heading + 90) * Math.PI / 180);
  
  // Triangle Ship
  ctx.fillStyle = '#f75104';
  ctx.beginPath();
  ctx.moveTo(0, -10 * zVal);
  ctx.lineTo(8 * zVal, 10 * zVal);
  ctx.lineTo(0, 6 * zVal);
  ctx.lineTo(-8 * zVal, 10 * zVal);
  ctx.closePath();
  ctx.fill();
  
  // Range Circle
  ctx.strokeStyle = 'rgba(247, 81, 4, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 100 * zVal, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.restore();

  animationFrameId = requestAnimationFrame(draw);
};

onMounted(() => {
  // Fix canvas resolution (simple approach)
  if (canvasRef.value) {
    const parent = canvasRef.value.parentElement;
    if (parent) {
      canvasRef.value.width = parent.clientWidth;
      canvasRef.value.height = parent.clientHeight;
    }
  }
  window.addEventListener('keydown', handleKeyDown);
  animationFrameId = requestAnimationFrame(draw);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
  cancelAnimationFrame(animationFrameId);
});

const onMapClick = (e: MouseEvent) => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  const width = canvas.width;
  const height = canvas.height;
  const centerX = (width / 2) + offset.value.x;
  const centerY = (height / 2) + offset.value.y;
  
  const scale = currentScale.value;

  // Collision detection for world objects
  let foundId: string | undefined;
  state.navigation.worldObjects.forEach(obj => {
      const rx = centerX + (obj.position.x - state.ship.position.x) * scale;
      const ry = centerY + (obj.position.y - state.ship.position.y) * scale;
      const dist = Math.sqrt((clickX - rx)**2 + (clickY - ry)**2);
      if (dist < 15) foundId = obj.id;
  });

  if (foundId) {
      const obj = state.navigation.worldObjects.find(x => x.id === foundId);
      if (obj) setSelection({ id: obj.id, x: obj.position.x, y: obj.position.y });
  } else {
      // Arbitrary Point
      const relClickX = clickX - centerX;
      const relClickY = clickY - centerY;
      const worldX = state.ship.position.x + (relClickX / scale);
      const worldY = state.ship.position.y + (relClickY / scale);
      
      setSelection({ x: worldX, y: worldY });
  }
};

const handleWheel = (e: WheelEvent) => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  zoom.value = Math.max(0.1, Math.min(5, zoom.value * delta));
};

const handleMouseDown = (e: MouseEvent) => {
  isDragging.value = true;
  lastMousePos.value = { x: e.clientX, y: e.clientY };
  dragStart.value = { x: e.clientX, y: e.clientY };
};

const handleMouseMove = (e: MouseEvent) => {
  if (!isDragging.value) return;
  const dx = e.clientX - lastMousePos.value.x;
  const dy = e.clientY - lastMousePos.value.y;
  offset.value.x += dx;
  offset.value.y += dy;
  lastMousePos.value = { x: e.clientX, y: e.clientY };
};

const handleMouseUp = (e: MouseEvent) => {
  if (isDragging.value) {
    const totalDist = Math.sqrt((e.clientX - dragStart.value.x)**2 + (e.clientY - dragStart.value.y)**2);
    // If we moved less than 5 pixels, treat it as a CLICK, else it was a PAN
    if (totalDist < 5) {
      onMapClick(e);
    }
  }
  isDragging.value = false;
};
</script>

<template>
  <div class="map-container">
    <canvas 
      ref="canvasRef" 
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
      @wheel="handleWheel"
    ></canvas>
    
    <div class="map-controls">
      <button v-if="isShipOut" @click="recenter" class="recenter-btn">
        RECENTER SHIP
      </button>
      <div class="zoom-indicator">ZOOM: {{ (zoom * 100).toFixed(0) }}%</div>
    </div>

    <div class="map-overlay">
      <button @click="scan" :disabled="state.coms.isScanning">
        {{ state.coms.isScanning ? 'SCANNING...' : 'INITIATE SCAN' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.map-container {
  position: relative;
  width: 100%;
  height: 100%;
  background: #000;
  border: 1px solid rgba(247, 81, 4, 0.2);
  overflow: hidden;
  cursor: crosshair;
}

canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.map-controls {
  position: absolute;
  top: 10px;
  left: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  pointer-events: none;
}

.recenter-btn {
  pointer-events: auto;
  background: rgba(247, 81, 4, 0.2);
  border: 1px solid var(--retro-primary);
  color: var(--retro-primary);
  padding: 5px 10px;
  font-family: 'VT323', monospace;
  cursor: pointer;
  animation: blink 1s infinite;
}

.zoom-indicator {
  color: var(--retro-primary);
  font-size: 0.8rem;
  opacity: 0.5;
}

.map-overlay {
  position: absolute;
  bottom: 10px;
  right: 10px;
}

button {
  background: transparent;
  border: 1px solid var(--retro-primary);
  color: var(--retro-primary);
  padding: 5px 15px;
  font-family: 'VT323', monospace;
  cursor: pointer;
}

button:hover:not(:disabled) {
  background: var(--retro-primary);
  color: #000;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@keyframes blink { 50% { opacity: 0.3; } }
.scan-fx {
  position: absolute;
  top: -1000px; left: -1000px;
  width: 200%; height: 200%;
  background: radial-gradient(circle, transparent 10%, rgba(247, 81, 4, 0.2) 20%, transparent 30%);
  animation: radar 2s linear infinite;
  pointer-events: none;
}

@keyframes radar {
  0% { transform: scale(0.1); opacity: 1; }
  100% { transform: scale(1.5); opacity: 0; }
}
</style>
