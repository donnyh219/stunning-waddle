import { CAR_DATABASE } from './data/cars.js';
import { MOD_DATABASE } from './data/upgrades.js';
import { TRACK_CONFIGS } from './data/tracks.js';
import { SceneManager } from './core/SceneManager.js';
import { InputManager } from './core/InputManager.js';
import { Vehicle } from './entities/Vehicle.js';
import { AIController } from './entities/AIController.js';
import { TrackBuilder } from './world/TrackBuilder.js';
import { CollisionSystem } from './physics/CollisionSystem.js';
import { UIManager } from './ui/UIManager.js';

class GameEngine {
  constructor() {
    this.sceneManager = new SceneManager('canvas-container');
    this.inputManager = new InputManager();

    this.player = null;
    this.aiVehicles = [];
    this.aiControllers = [];
    this.trackData = null;
    this.crashMode = 'realistic';

    this.clock = new THREE.Clock();

    this.ui = new UIManager(CAR_DATABASE, MOD_DATABASE, TRACK_CONFIGS, (config) => this.startRace(config));
    this.showMenuPreview();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // Show a small 3D scene behind the setup menu instead of an empty blue canvas.
  // startRace() removes these preview objects before building the selected race.
  showMenuPreview() {
    this.trackData = TrackBuilder.build(this.sceneManager.scene, TRACK_CONFIGS[0]);

    const previewCar = new Vehicle(CAR_DATABASE[0], MOD_DATABASE[0]);
    previewCar.position.set(0, 0.4, 0);
    previewCar.heading = Math.PI;
    this.player = previewCar;
    this.sceneManager.scene.add(previewCar.mesh.root);
  }

  startRace(config) {
    this.crashMode = config.damageMode;

    // Reset Existing World Objects
    if (this.trackData) {
      this.sceneManager.scene.remove(this.trackData.mesh);
      this.trackData.barriers.forEach(b => this.sceneManager.scene.remove(b.mesh));
    }
    if (this.player) this.sceneManager.scene.remove(this.player.mesh.root);
    this.aiVehicles.forEach(ai => this.sceneManager.scene.remove(ai.mesh.root));
    this.aiVehicles = [];
    this.aiControllers = [];

    // 1. Build Circuit
    this.trackData = TrackBuilder.build(this.sceneManager.scene, TRACK_CONFIGS[config.trackId]);

    // 2. Spawn Player
    const pData = CAR_DATABASE.find(c => c.id === config.carId);
    const pMod = MOD_DATABASE.find(m => m.id === config.modId);
    this.player = new Vehicle(pData, pMod, false);
    this.player.position.set(0, 0.4, 0);
    this.player.heading = Math.PI;
    this.sceneManager.scene.add(this.player.mesh.root);

    // 3. Spawn 5 AI Competitor NPCs
    for (let i = 1; i <= 5; i++) {
      const aiData = CAR_DATABASE[(config.carId + i * 5) % CAR_DATABASE.length];
      const aiMod = MOD_DATABASE[(config.modId + i) % MOD_DATABASE.length];
      const ai = new Vehicle(aiData, aiMod, true);

      // Stagger starting grid
      ai.position.set((i % 2 === 0 ? 4 : -4), 0.4, -i * 14);
      ai.heading = Math.PI;
      ai.progressT = -(i * 0.015);

      this.sceneManager.scene.add(ai.mesh.root);
      this.aiVehicles.push(ai);
      this.aiControllers.push(new AIController(ai));
    }
  }

  updateCamera(dt) {
    if (!this.player) return;
    const offset = new THREE.Vector3(0, 3.2, -7.2);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.heading);
    const target = this.player.position.clone().add(offset);
    this.sceneManager.camera.position.lerp(target, 14 * dt);
    this.sceneManager.camera.lookAt(this.player.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
  }

  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.1);

    if (this.player && this.trackData) {
      // 1. Update Player
      this.player.update(dt, this.inputManager.getState(), this.trackData.spline);

      // 2. Update AI Drivers
      this.aiControllers.forEach(ai => ai.update(dt, this.trackData.spline));

      // 3. Physics & Impact Simulation
      CollisionSystem.resolve(this.player, this.aiVehicles, this.trackData.barriers, this.crashMode);

      // 4. Update Chase Camera
      this.updateCamera(dt);

      // 5. Update HUD Metrics & Position Tracking
      const ranking = [this.player, ...this.aiVehicles].sort((a, b) => b.progressT - a.progressT);
      const position = ranking.indexOf(this.player) + 1;
      this.ui.updateHUD(this.player, position, ranking.length);
    }

    this.sceneManager.render();
  }
}

// Instantiate Engine on Script Load
window.addEventListener('DOMContentLoaded', () => {
  new GameEngine();
});
