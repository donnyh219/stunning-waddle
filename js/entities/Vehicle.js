import { CarMeshBuilder } from './CarMeshBuilder.js';

export class Vehicle {
  constructor(carData, modData, isAI = false) {
    this.data = carData;
    this.mod = modData;
    this.isAI = isAI;

    // Dynamics configuration
    this.maxSpeed = (carData.topSpeed / 3.6) * (modData.power || 1.0);
    this.accelPower = carData.acceleration * (modData.power || 1.0);
    this.brakePower = carData.braking * (modData.brake || 1.0);
    this.grip = carData.handling * (modData.grip || 1.0);
    this.mass = carData.mass * (modData.weight || 1.0);

    // State
    this.speed = 0;
    this.heading = 0;
    this.steerAngle = 0;
    this.health = 100;
    this.currentLap = 1;
    this.progressT = 0;

    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();

    this.mesh = CarMeshBuilder.build(carData.color);
  }

  update(dt, input, trackSpline) {
    // 1. Throttle / Longitudinal Force
    if (input.throttle > 0) {
      const powerCurve = Math.max(0.08, 1.0 - (this.speed / this.maxSpeed));
      this.speed += input.throttle * this.accelPower * powerCurve * dt;
    }

    // 2. Braking & Reverse
    if (input.brake > 0) {
      if (this.speed > 0.4) {
        this.speed -= input.brake * this.brakePower * dt;
      } else {
        this.speed -= input.brake * (this.brakePower * 0.45) * dt;
      }
    }

    // Drag / Rolling Resistance
    this.speed *= (1.0 - (0.003 + (this.mod.aero || 0.0) * 0.012));

    // 3. Steering & Slip
    const speedRatio = Math.min(1.0, Math.abs(this.speed) / 14);
    this.steerAngle = input.steer * (0.038 * this.grip) * speedRatio;
    this.heading += this.steerAngle * (this.speed >= 0 ? 1 : -1);

    // Front wheel mesh rotation
    this.mesh.wheels[0].rotation.y = input.steer * 0.52;
    this.mesh.wheels[1].rotation.y = input.steer * 0.52;

    // 4. Position Integration
    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.velocity.copy(forward).multiplyScalar(this.speed);
    this.position.addScaledVector(this.velocity, dt);

    // Wheel Roll Animation
    const wheelRotDelta = (this.speed * dt) / 0.42;
    this.mesh.wheels.forEach(w => w.rotation.x += wheelRotDelta);

    // Visual Transforms
    this.mesh.root.position.copy(this.position);
    this.mesh.root.rotation.y = this.heading;

    // Body Roll Dynamics
    this.mesh.body.rotation.z = -this.steerAngle * 0.65;
    this.mesh.body.rotation.x = (input.throttle - input.brake) * 0.025;

    // Track Lap Progression
    if (trackSpline) {
      const pt = trackSpline.getPointAt(this.progressT % 1.0);
      if (this.position.distanceTo(pt) < 35) {
        this.progressT += (this.speed * dt) / trackSpline.getLength();
        if (this.progressT >= 1.0) {
          this.currentLap++;
          this.progressT %= 1.0;
        }
      }
    }
  }

  triggerCrash(intensity, normal, mode) {
    if (mode === 'invincible') return;

    this.speed *= (mode === 'arcade' ? -0.4 : -0.22);
    this.position.add(normal.multiplyScalar(0.75));

    const dmg = intensity * (mode === 'realistic' ? 15 : 5);
    this.health = Math.max(5, this.health - dmg);

    if (mode === 'realistic') {
      this.accelPower *= 0.94;
      this.deformMesh();
    }
  }

  deformMesh() {
    const pos = this.mesh.body.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (Math.random() < 0.28) {
        pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * 0.18);
        pos.setY(i, pos.getY(i) + (Math.random() - 0.5) * 0.14);
        pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * 0.22);
      }
    }
    pos.needsUpdate = true;
    this.mesh.body.geometry.computeVertexNormals();
  }
}
