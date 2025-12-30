import { reactive, readonly } from 'vue';

// --- Constants ---

const MAX_TURN_RATE = 10;

// --- Interfaces ---

interface Point { x: number; y: number; }

interface CrewMember {
    id: string;
    name: string;
    vitals: number; // 0-100%
    status: 'OPTIMAL' | 'CONSCIOUS' | 'UNCONSCIOUS' | 'DEAD';
    isSuited: boolean;
    suitPressure: number; // 0-100%
}

interface WorldObject {
    id: string;
    name: string;
    type: 'STATION' | 'PLANET' | 'ASTEROID' | 'SHIP';
    position: Point;
    signature: number;
}

interface CargoItem {
    id: string;
    name: string;
    quantity: number;
    type: 'MINERAL' | 'CONSUMABLE' | 'EQUIPMENT';
}

interface Weapon {
    id: string;
    name: string;
    ammo: number;
    maxAmmo: number;
    temperature: number;
    status: 'READY' | 'CHARGING' | 'OVERHEATED' | 'EMPTY';
}

interface GameState {
    ship: {
        name: string;
        faction: string;
        registryId: string;
        hull: number;
        maxHull: number;
        heading: number; // 0-360
        position: Point;
        velocity: Point; // Vector
        gForce: number;
    };
    reactor: {
        status: 'ACTIVE' | 'INACTIVE' | 'FAILING';
        fuelPellets: number;
        currentPelletIntegrity: number;
        temperature: number;
        output: number;
        powerDraw: {
            lifeSupport: number;
            coms: number;
            drive: number;
            weapons: number;
        }
    };
    lifeSupport: {
        co2RecyclerStatus: 'ACTIVE' | 'INACTIVE' | 'FAILING';
        o2Level: number;
        temperature: number;
        pressure: number;
        crew: CrewMember[];
    };
    navigation: {
        driveStatus: 'ACTIVE' | 'INACTIVE';
        thrust: number; // 0-100%
        selectedTarget: { id?: string, x: number, y: number } | null; // Can be object ID or raw coords
        plottedPath: { x: number, y: number } | null; // Target Coords
        autopilotActive: boolean; // NEW
        brakingActive: boolean;
        guidanceVector: { x: number, y: number } | null;
        lockedTrajectory: {
            flipPoint: { x: number, y: number } | null;
            flipV: { x: number, y: number } | null;
            flipA: { x: number, y: number } | null;
            startA: { x: number, y: number } | null;
        } | null;
        worldObjects: WorldObject[];
    };
    coms: {
        logs: string[];
        isScanning: boolean;
        scanType: 'WIDE' | 'TIGHT';
    };
    cargo: {
        items: CargoItem[];
        capacity: number;
        used: number;
    };
    weapons: {
        list: Weapon[];
    };
}

// --- Initial State ---

const state = reactive<GameState>({
    ship: {
        name: "ICARUS II",
        faction: "U.N.E.",
        registryId: "XJ-229",
        hull: 100,
        maxHull: 100,
        heading: 0,
        position: { x: 0, y: 0 },
        velocity: { x: 0, y: 0 },
        gForce: 0
    },
    reactor: {
        status: 'ACTIVE',
        fuelPellets: 24,
        currentPelletIntegrity: 100,
        temperature: 450,
        output: 8500,
        powerDraw: {
            lifeSupport: 1200,
            coms: 400,
            drive: 0,
            weapons: 300
        }
    },
    lifeSupport: {
        co2RecyclerStatus: 'ACTIVE',
        o2Level: 98.4,
        temperature: 21.5,
        pressure: 101.3,
        crew: [
            { id: 'c1', name: 'Cmdr. Shepard', vitals: 100, status: 'OPTIMAL', isSuited: false, suitPressure: 100 },
            { id: 'c2', name: 'Lt. Ripley', vitals: 98, status: 'OPTIMAL', isSuited: false, suitPressure: 100 },
            { id: 'c3', name: 'Eng. Isaac', vitals: 100, status: 'OPTIMAL', isSuited: false, suitPressure: 100 },
        ]
    },
    navigation: {
        driveStatus: 'ACTIVE',
        thrust: 0,
        selectedTarget: null,
        plottedPath: null,
        autopilotActive: false,
        brakingActive: false,
        guidanceVector: null,
        lockedTrajectory: null,
        worldObjects: [
            { id: 'w1', name: 'Helios Station', type: 'STATION', position: { x: 500, y: -800 }, signature: 100 },
            { id: 'w2', name: 'Asteroid Field Alpha', type: 'ASTEROID', position: { x: -1200, y: 200 }, signature: 20 },
            { id: 'w3', name: 'Mars Colony', type: 'PLANET', position: { x: 3000, y: 5000 }, signature: 500 },
        ]
    },
    coms: {
        logs: [
            '> SYSTEM BOOT SEQUENCE INITIATED...',
            '> REACTOR CORE: ONLINE',
            '> LIFE SUPPORT: ONLINE',
            '> WAITING FOR COMMAND...'
        ],
        isScanning: false,
        scanType: 'WIDE'
    },
    cargo: {
        items: [
            { id: 'i1', name: 'Iron Ore', quantity: 420, type: 'MINERAL' },
            { id: 'i2', name: 'Emergency Rations', quantity: 50, type: 'CONSUMABLE' },
        ],
        capacity: 1000,
        used: 470
    },
    weapons: {
        list: [
            { id: 'wp1', name: 'Pulse Laser MK1', ammo: 100, maxAmmo: 100, temperature: 20, status: 'READY' },
            { id: 'wp2', name: 'Torpedo Launcher', ammo: 4, maxAmmo: 4, temperature: 20, status: 'READY' }
        ]
    }
});

// --- Logic ---

const addLog = (message: string) => {
    state.coms.logs.unshift(`> ${message}`);
    if (state.coms.logs.length > 15) state.coms.logs.pop();
};

const updatePowerDraw = () => {
    let driveDraw = 0;
    if (state.navigation.driveStatus === 'ACTIVE') {
        driveDraw = 500 + (state.navigation.thrust * 50);
    }
    state.reactor.powerDraw.drive = driveDraw;
};

const updatePhysics = () => {
    const { driveStatus, plottedPath, autopilotActive, brakingActive } = state.navigation;
    let { thrust } = state.navigation;
    const G_FACTOR = 30;

    // --- Autopilot / Brake Logic Overrides ---
    if (brakingActive) {
        const speed = Math.sqrt(state.ship.velocity.x ** 2 + state.ship.velocity.y ** 2);
        if (speed < 0.3) {
            state.navigation.thrust = 0;
            state.navigation.brakingActive = false;
            state.ship.velocity = { x: 0, y: 0 };
            addLog('NAV COMPUTER: EMERGENCY BRAKE COMPLETE.');
        } else {
            const vHeading = Math.atan2(state.ship.velocity.y, state.ship.velocity.x) * (180 / Math.PI);
            const brakeHeading = vHeading + 180;
            let diff = brakeHeading - state.ship.heading;
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;

            if (Math.abs(diff) < 10) {
                state.navigation.thrust = 100;
            } else {
                state.navigation.thrust = 0;
            }
            state.ship.heading += Math.sign(diff) * Math.min(Math.abs(diff), MAX_TURN_RATE);
        }
    } else if (autopilotActive && plottedPath) {
        const relPX = plottedPath.x - state.ship.position.x;
        const relPY = plottedPath.y - state.ship.position.y;
        const dist = Math.sqrt(relPX ** 2 + relPY ** 2);
        const speed = Math.sqrt(state.ship.velocity.x ** 2 + state.ship.velocity.y ** 2);

        // Constants from strategy
        const aMax = 0.33; // 6G safety limit (6 / 30 = 0.2), 10G = 0.33
        const dt = 1.0;
        const tBuffer = 1.5;

        // Arrival Check
        if (dist < 30 && speed < 0.2) {
            state.navigation.thrust = 0;
            state.navigation.autopilotActive = false;
            state.ship.velocity = { x: 0, y: 0 };
            state.navigation.guidanceVector = null;
            state.navigation.lockedTrajectory = null;
            addLog('AUTOPILOT: MISSION SUCCESS. ARRIVED AT COORDINATES.');
        } else {
            // 1. Estimate Time Remaining (t_rem)
            const tMinBrake = speed / aMax;
            const tNeededForDist = Math.sqrt(2 * dist / aMax);
            let tRem = Math.max(tMinBrake, tNeededForDist) * tBuffer;
            tRem = Math.max(tRem, dt * 2);

            // 2. Calculate Guidance Acceleration (A_guidance)
            const ax_guidance = (2 * relPX - 2 * state.ship.velocity.x * tRem) / (tRem ** 2);
            const ay_guidance = (2 * relPY - 2 * state.ship.velocity.y * tRem) / (tRem ** 2);
            const magA = Math.sqrt(ax_guidance ** 2 + ay_guidance ** 2);

            if (magA > 1e-6) {
                // 3. Align Ship Heading with A_guidance
                const targetH = Math.atan2(ay_guidance, ax_guidance) * (180 / Math.PI);
                let diff = targetH - state.ship.heading;
                while (diff > 180) diff -= 360;
                while (diff < -180) diff += 360;

                state.ship.heading += Math.sign(diff) * Math.min(Math.abs(diff), MAX_TURN_RATE);

                // 4. Set Thrust (Only fire if aligned)
                if (Math.abs(diff) < 5) {
                    const actualA = Math.min(magA, aMax);
                    // Map acceleration to thrust percentage using autopilot's pMax (0.3)
                    const autopilotPMax = 0.3;
                    state.navigation.thrust = Math.min(100, (actualA / autopilotPMax) * 100);
                    state.navigation.guidanceVector = { x: ax_guidance, y: ay_guidance };
                } else {
                    state.navigation.thrust = 0;
                    state.navigation.guidanceVector = { x: ax_guidance, y: ay_guidance };
                }
            } else {
                state.navigation.thrust = 0;
                state.navigation.guidanceVector = null;
            }
        }
    } else {
        state.navigation.guidanceVector = null;
    }

    // Sync local thrust for the physics integration below
    thrust = state.navigation.thrust;

    // 4. Calculate Final Acceleration Vector for this tick
    let ax = 0;
    let ay = 0;

    if (driveStatus === 'ACTIVE' && thrust > 0) {
        const rad = state.ship.heading * (Math.PI / 180);
        // Autopilot capped at 0.3, Manual uses full 0.4
        const pMax = autopilotActive ? 0.3 : 0.4;
        const thrustPower = (thrust / 100) * pMax;
        ax = Math.cos(rad) * thrustPower;
        ay = Math.sin(rad) * thrustPower;
    }

    // 2. Momentum & Drift
    state.ship.velocity.x += ax;
    state.ship.velocity.y += ay;
    state.ship.position.x += state.ship.velocity.x;
    state.ship.position.y += state.ship.velocity.y;

    const speed = Math.sqrt(state.ship.velocity.x ** 2 + state.ship.velocity.y ** 2);

    // 4. Combined G-Force & Directional Tolerance
    // Real G-force is the magnitude of the actual acceleration vector applied to the ship
    const accelMag = Math.sqrt(ax * ax + ay * ay);
    state.ship.gForce = accelMag * G_FACTOR;

    // Determine Tolerance: 15G for longitudinal (linear), 10G for lateral/combined
    const gThreshold = 15; // In our Newtonian model, all thrust is currently longitudinal (along heading)

    // 5. Crew Damage Logic
    state.lifeSupport.crew.forEach(c => {
        if (c.status === 'DEAD') return;

        let gDamage = 0;
        // Sustained damage if over threshold
        if (state.ship.gForce > gThreshold + 5) {
            gDamage = 2.0; // Rapid failure (e.g. >20G linear or >15G lateral)
        } else if (state.ship.gForce > gThreshold) {
            gDamage = 0.5; // Strained
        }

        if (gDamage > 0) {
            c.vitals -= gDamage;
            if (c.vitals <= 0) {
                c.vitals = 0;
                c.status = 'DEAD';
                addLog(`MEDICAL: CASUALTY REPORTED - ${c.name.toUpperCase()} K.I.A. (${Math.round(state.ship.gForce)}G LOAD)`);
            } else if (c.vitals < 30) {
                c.status = 'UNCONSCIOUS';
            }
        } else if (c.vitals < 100) {
            // Slow recovery when under threshold
            c.vitals += 0.05;
            if (c.vitals > 35 && c.status === 'UNCONSCIOUS') c.status = 'OPTIMAL';
            if (c.vitals > 100) c.vitals = 100;
        }
    });

    // 6. Arrival Logic
    if (plottedPath) {
        const dist = Math.sqrt((plottedPath.x - state.ship.position.x) ** 2 + (plottedPath.y - state.ship.position.y) ** 2);
        if (dist < 30 && speed < 0.2) {
            state.navigation.plottedPath = null;
            state.navigation.thrust = 0;
            state.navigation.autopilotActive = false;
            state.ship.velocity = { x: 0, y: 0 };
            addLog('NAV COMPUTER: OBJECTIVE REACHED. DOCKING COMPLETE.');
        }
    }
};

const updateReactor = () => {
    if (state.reactor.status !== 'ACTIVE') return;
    const consumptionRate = 0.05 + (state.navigation.thrust / 200);
    state.reactor.currentPelletIntegrity -= consumptionRate;
    if (state.reactor.currentPelletIntegrity <= 0) {
        if (state.reactor.fuelPellets > 0) {
            state.reactor.fuelPellets--;
            state.reactor.currentPelletIntegrity = 100;
            addLog('WARNING: FUEL PELLET DEPLETED. CYCLING NEW CORE.');
        } else {
            state.reactor.status = 'INACTIVE';
            addLog('CRITICAL: REACTOR FUEL EMPTY. SHUTDOWN IMMINENT.');
        }
    }
    const targetTemp = 450 + (state.navigation.thrust * 2);
    state.reactor.temperature += (targetTemp - state.reactor.temperature) * 0.1;
    state.reactor.temperature += (Math.random() * 2 - 1); // Jitter
};

const updateWeapons = () => {
    state.weapons.list.forEach(w => {
        // Passive Cooling
        if (w.temperature > 22) w.temperature -= 0.2;

        // Status Logic
        if (w.status === 'OVERHEATED' && w.temperature < 40) {
            w.status = 'READY';
        }
    });
};


const calculateTrajectory = () => {
    if (!state.navigation.plottedPath) return;

    const t = state.navigation.plottedPath;
    let simX = state.ship.position.x;
    let simY = state.ship.position.y;
    let simVx = state.ship.velocity.x;
    let simVy = state.ship.velocity.y;
    let simH = state.ship.heading;

    let flipPoint: { x: number, y: number } | null = null;
    let flipV: { x: number, y: number } | null = null;
    let flipA: { x: number, y: number } | null = null;
    let startA: { x: number, y: number } | null = null;
    let phase: 'ACCEL' | 'BRAKE' = 'ACCEL';

    const aMax = 0.33;
    const maxFrames = 1500;

    for (let i = 0; i < maxFrames; i++) {
        const relPX = t.x - simX;
        const relPY = t.y - simY;
        const dist = Math.sqrt(relPX ** 2 + relPY ** 2);
        const speed = Math.sqrt(simVx ** 2 + simVy ** 2);

        const tMinBrake = speed / aMax;
        const tNeededForDist = Math.sqrt(2 * dist / aMax);
        let tRem = Math.max(tMinBrake, tNeededForDist) * 1.5;
        tRem = Math.max(tRem, 2.0);

        const axGuidance = (2 * relPX - 2 * simVx * tRem) / (tRem ** 2);
        const ayGuidance = (2 * relPY - 2 * simVy * tRem) / (tRem ** 2);
        const magA = Math.sqrt(axGuidance ** 2 + ayGuidance ** 2);

        if (i === 0) startA = { x: axGuidance, y: ayGuidance };

        // Detect flip
        const dotProd = (axGuidance * simVx + ayGuidance * simVy);
        const isCounterThrust = dotProd < -0.1 && phase === 'ACCEL' && speed > 3.0 && i > 20;

        if (isCounterThrust) {
            phase = 'BRAKE';
            flipPoint = { x: simX, y: simY };
            flipV = { x: simVx, y: simVy };
            flipA = { x: axGuidance, y: ayGuidance };
        }

        // Simulate physics
        const requestedA = Math.min(magA, aMax);
        const targetH = Math.atan2(ayGuidance, axGuidance) * (180 / Math.PI);

        let diff = targetH - simH;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;

        simH += Math.abs(diff) < MAX_TURN_RATE ? diff : Math.sign(diff) * MAX_TURN_RATE;

        if (Math.abs(diff) < 5) {
            const rad = simH * (Math.PI / 180);
            simVx += Math.cos(rad) * requestedA;
            simVy += Math.sin(rad) * requestedA;
        }

        simX += simVx;
        simY += simVy;

        if (dist < 30 && speed < 0.2) break;
    }

    state.navigation.lockedTrajectory = {
        flipPoint,
        flipV,
        flipA,
        startA
    };
};

const gameLoop = () => {
    updatePowerDraw();
    updatePhysics();
    updateReactor();
    updateWeapons();
};

// Start Loop
setInterval(gameLoop, 100);

export default {
    state: readonly(state),
    addLog,
    setThrust: (val: number) => state.navigation.thrust = val,
    toggleDrive: () => state.navigation.driveStatus = state.navigation.driveStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
    toggleAutopilot: () => {
        state.navigation.autopilotActive = !state.navigation.autopilotActive;
        if (state.navigation.autopilotActive) {
            calculateTrajectory(); // Calculate trajectory when enabling
            addLog('AUTOPILOT: ENGAGED.');
        } else {
            addLog('AUTOPILOT: DISENGAGED.');
        }
    },
    toggleBraking: () => {
        state.navigation.brakingActive = !state.navigation.brakingActive;
        if (state.navigation.brakingActive) {
            state.navigation.autopilotActive = false;
            addLog('NAV COMPUTER: EMERGENCY BRAKE ENGAGED.');
        } else {
            addLog('NAV COMPUTER: EMERGENCY BRAKE DISENGAGED.');
        }
    },
    rotateShip: (deg: number) => {
        if (state.navigation.autopilotActive || state.navigation.brakingActive) return;
        state.ship.heading += deg;
        // Keep in 0-360
        while (state.ship.heading < 0) state.ship.heading += 360;
        while (state.ship.heading >= 360) state.ship.heading -= 360;
    },
    toggleSuit: (crewId: string) => {
        const c = state.lifeSupport.crew.find(x => x.id === crewId);
        if (c) c.isSuited = !c.isSuited;
    },
    scan: () => {
        state.coms.isScanning = true;
        setTimeout(() => {
            state.coms.isScanning = false;
            addLog(`SCAN COMPLETE. ${state.navigation.worldObjects.length} CONTACTS FOUND.`);
        }, 2000);
    },
    // Set target (visual selection)
    setSelection: (target: { id?: string, x: number, y: number } | null) => {
        state.navigation.selectedTarget = target;
    },
    // Plot path (nav computer lock)
    plotCourse: () => {
        if (state.navigation.selectedTarget) {
            const t = state.navigation.selectedTarget;
            state.navigation.plottedPath = { x: t.x, y: t.y };
            const name = t.id ? state.navigation.worldObjects.find(w => w.id === t.id)?.name : `COORDS ${t.x.toFixed(0)}:${t.y.toFixed(0)}`;

            calculateTrajectory(); // Calculate trajectory when plotting

            addLog(`NAV COMPUTER: COURSE PLOTTED TO ${name}`);
        }
    },
    fireWeapon: (weaponId: string) => {
        const w = state.weapons.list.find(x => x.id === weaponId);
        if (!w || w.status !== 'READY' || w.ammo <= 0) return;

        w.ammo--;
        w.temperature += 15;

        if (w.temperature > 90) {
            w.status = 'OVERHEATED';
            addLog(`CRITICAL: ${w.name} OVERHEATED!`);
        } else {
            w.status = 'CHARGING';
            setTimeout(() => {
                if (w.status === 'CHARGING') w.status = 'READY';
            }, 800);
        }
        addLog(`WEAPONS: FIRED ${w.name}`);
    }
};
