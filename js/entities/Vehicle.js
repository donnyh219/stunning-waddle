import { CarMeshBuilder } from './CarMeshBuilder.js';

export class Vehicle {
  constructor(carData, modData, isAI = false) {
    this.data = carData;
    this.mod = modData;
    this.isAI = isAI;

    this.maxSpeed = (carData.topSpeed / 3.6) * (modData.power || 1.0);
    this.accelPower = carData.acceleration * (modData.power || 1.0);
    this.brakePower = carData.braking * (modData.brake || 1.0);
    this.grip = carData.handling * (modData.grip || 1.0);
    this.mass = carData.mass * (modData.weight || 1.0);

    this.speed = 0;
    this.heading = 0;
    this.steerAngle = 0;
    this.steerInput = 0;
    this.driftVelocity = 0;
    this.nitro = 100;
    this.nitroActive = false;
    this.health = 100;
    this.currentLap = 1;
    this.progressT = 0;

    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.lateral = new THREE.Vector3();

    this.mesh = CarMeshBuilder.build(carData.color);
  }

  update(dt, input, trackSpline) {
    if (dt <= 0) return;

    const throttle = THREE.MathUtils.clamp(input.throttle || 0, 0, 1);
    const brake = THREE.MathUtils.clamp(input.brake || 0, 0, 1);
    const steer = THREE.MathUtils.clamp(input.steer || 0, -1, 1);
    const drifting = THREE.MathUtils.clamp(input.drift || 0, 0, 1);
    const nitroRequested = THREE.MathUtils.clamp(input.nitro || 0, 0, 1);

    this.nitroActive = Boolean(nitroRequested && throttle > 0 && this.nitro > 0.5);
    if (this.nitroActive) this.nitro = Math.max(0, this.nitro - 22 * dt);
    else this.nitro = Math.min(100, this.nitro + 5.5 * dt);

    this.steerInput += (steer - this.steerInput) * (1 - Math.exp(-8 * dt));

    if (throttle > 0) {
      const nitroBoost = this.nitroActive ? 1.75 : 1;
      const nitroLimit = this.nitroActive ? this.maxSpeed * 1.28 : this.maxSpeed;
      const powerCurve = THREE.MathUtils.clamp(1 - this.speed / Math.max(nitroLimit, 1), 0.08, 1);
      this.speed += throttle * this.accelPower * powerCurve * nitroBoost * dt;
    }
    if (brake > 0) {
      if (this.speed > 0) this.speed = Math.max(0, this.speed - brake * this.brakePower * dt);
      else this.speed -= brake * this.brakePower * 0.45 * dt;
    }

    const drag = Math.max(0, 0.003 + (this.mod.aero || 0) * 0.012);
    this.speed *= Math.exp(-drag * dt * 60);
    this.speed = THREE.MathUtils.clamp(this.speed, -this.maxSpeed * 0.35, this.nitroActive ? this.maxSpeed * 1.28 : this.maxSpeed);

    const speedRatio = Math.min(1, Math.abs(this.speed) / 14);
    const steeringGain = drifting ? 1.2 : 1;
    this.steerAngle = this.steerInput * (0.038 * this.grip) * speedRatio * steeringGain;
    this.heading += this.steerAngle * (this.speed >= 0 ? 1 : -1) * dt * 60;

    this.mesh.wheels[0].rotation.y = this.steerInput * 0.52;
    this.mesh.wheels[1].rotation.y = this.steerInput * 0.52;

    this.forward.set(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.lateral.set(Math.cos(this.heading), 0, -Math.sin(this.heading));

    if (drifting && speedRatio > 0) {
      this.driftVelocity += this.steerInput * Math.abs(this.speed) * 0.9 * dt;
      this.driftVelocity = THREE.MathUtils.clamp(this.driftVelocity, -Math.abs(this.speed) * 0.45, Math.abs(this.speed) * 0.45);
      this.speed *= Math.exp(-Math.abs(this.driftVelocity) / Math.max(Math.abs(this.speed), 1) * 0.3 * dt);
    } else {
      this.driftVelocity *= Math.exp(-8 * dt);
    }

    this.velocity.copy(this.forward).multiplyScalar(this.speed).addScaledVector(this.lateral, this.driftVelocity);
    this.position.addScaledVector(this.velocity, dt);

    const wheelRotDelta = (this.speed * dt) / 0.42;
    this.mesh.wheels.forEach(wheel => { wheel.rotation.x += wheelRotDelta; });

    this.mesh.root.position.copy(this.position);
    this.mesh.root.rotation.y = this.heading;
    this.mesh.body.rotation.z = -this.steerAngle * (drifting ? 1.05 : 0.65);
    this.mesh.body.rotation.x = (throttle - brake) * 0.025;

    if (trackSpline) {
      const pt = trackSpline.getPointAt(this.progressT);
      if (this.position.distanceTo(pt) < 35) {
        this.progressT += (this.speed * dt) / trackSpline.getLength();
        if (this.progressT >= 1) {
          this.currentLap++;
          this.progressT %= 1;
        } else if (this.progressT < 0) {
          this.progressT = (this.progressT % 1 + 1) % 1;
        }
      }
    }
  }

  triggerCrash(intensity, normal, mode) {
    if (mode === 'invincible') return;

    this.speed *= mode === 'arcade' ? -0.4 : -0.22;
    this.nitro = Math.max(0, this.nitro - 12);
    this.position.add(normal.multiplyScalar(0.75));

    const damage = intensity * (mode === 'realistic' ? 15 : 5);
    this.health = Math.max(5, this.health - damage);

    if (mode === 'realistic') {
      this.accelPower *= 0.94;
      this.deformMesh();
    }
  }

  deformMesh() {
    const positions = this.mesh.body.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      if (Math.random() < 0.28) {
        positions.setX(i, positions.getX(i) + (Math.random() - 0.5) * 0.18);
        positions.setY(i, positions.getY(i) + (Math.random() - 0.5) * 0.14);
        positions.setZ(i, positions.getZ(i) + (Math.random() - 0.5) * 0.22);
      }
    }
    positions.needsUpdate = true;
    this.mesh.body.geometry.computeVertexNormals();
  }
}
