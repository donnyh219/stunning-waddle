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

    this.ui = new UIManager(CAR_DATABASE, MOD_DATABASE, TRACK_CONFIGS, config => this.startRace(config));
    this.showMenuPreview();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  getTrackPose(progress, laneOffset = 0) {
    const t = ((progress % 1) + 1) % 1;
    const point = this.trackData.spline.getPointAt(t);
    const tangent = this.trackData.spline.getTangentAt(t).normalize();
    const lateral = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    point.addScaledVector(lateral, laneOffset);
    return { point, heading: Math.atan2(tangent.x, tangent.z) };
  }

  placeVehicle(vehicle, progress, laneOffset = 0) {
    const pose = this.getTrackPose(progress, laneOffset);
    vehicle.position.set(pose.point.x, 0.4, pose.point.z);
    vehicle.heading = pose.heading;
    vehicle.progressT = ((progress % 1) + 1) % 1;
  }

  showMenuPreview() {
    this.trackData = TrackBuilder.build(this.sceneManager.scene, TRACK_CONFIGS[0]);
    this.player = new Vehicle(CAR_DATABASE[0], MOD_DATABASE[0]);
    this.placeVehicle(this.player, 0);
    this.sceneManager.scene.add(this.player.mesh.root);
  }

  clearTrack() {
    if (!this.trackData) return;

    const { mesh, edgeMeshes = [], barriers = [] } = this.trackData;
    [mesh, ...edgeMeshes, ...barriers.map(barrier => barrier.mesh)].forEach(object => {
      if (!object) return;
      this.sceneManager.scene.remove(object);
      object.geometry?.dispose();
      if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
      else object.material?.dispose();
    });
    this.trackData = null;
  }

  startRace(config) {
    const carData = CAR_DATABASE.find(car => car.id === config.carId) || CAR_DATABASE[0];
    const modData = MOD_DATABASE.find(mod => mod.id === config.modId) || MOD_DATABASE[0];
    const trackConfig = TRACK_CONFIGS[config.trackId] || TRACK_CONFIGS[0];
    this.crashMode = config.damageMode || 'realistic';

    this.clearTrack();
    if (this.player) this.sceneManager.scene.remove(this.player.mesh.root);
    this.aiVehicles.forEach(vehicle => this.sceneManager.scene.remove(vehicle.mesh.root));
    this.aiVehicles = [];
    this.aiControllers = [];

    this.trackData = TrackBuilder.build(this.sceneManager.scene, trackConfig);

    this.player = new Vehicle(carData, modData, false);
    this.placeVehicle(this.player, 0);
    this.sceneManager.scene.add(this.player.mesh.root);

    for (let i = 1; i <= 5; i++) {
      const aiData = CAR_DATABASE[(config.carId + i * 5) % CAR_DATABASE.length];
      const aiMod = MOD_DATABASE[(config.modId + i) % MOD_DATABASE.length];
      const ai = new Vehicle(aiData, aiMod, true);
      const progress = i * 0.008;
      const laneOffset = i % 2 === 0 ? 4 : -4;
      this.placeVehicle(ai, progress, laneOffset);
      this.sceneManager.scene.add(ai.mesh.root);
      this.aiVehicles.push(ai);
      this.aiControllers.push(new AIController(ai, laneOffset));
    }

    const offset = new THREE.Vector3(0, 3.2, -7.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.heading);
    this.sceneManager.camera.position.copy(this.player.position).add(offset);
    this.sceneManager.camera.lookAt(this.player.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
  }

  updateCamera(dt) {
    if (!this.player) return;
    const offset = new THREE.Vector3(0, 3.2, -7.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.heading);
    const target = this.player.position.clone().add(offset);
    this.sceneManager.camera.position.lerp(target, Math.min(1, 14 * dt));
    this.sceneManager.camera.lookAt(this.player.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
  }

  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.1);

    if (this.player && this.trackData) {
      const menuOverlay = document.getElementById('menu-overlay');
      if (!menuOverlay || menuOverlay.classList.contains('hidden')) {
        this.player.update(dt, this.inputManager.getState(), this.trackData.spline);
        this.aiControllers.forEach(controller => controller.update(dt, this.trackData.spline));
        CollisionSystem.resolve(this.player, this.aiVehicles, this.trackData.barriers, this.crashMode);
        this.updateCamera(dt);
        const ranking = [this.player, ...this.aiVehicles].sort((a, b) => b.progressT - a.progressT);
        this.ui.updateHUD(this.player, ranking.indexOf(this.player) + 1, ranking.length);
      }
    }

    this.sceneManager.render();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GameEngine();
});
