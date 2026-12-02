export class AIController {
  constructor(vehicle, laneOffset = 0) {
    this.vehicle = vehicle;
    this.laneOffset = laneOffset;
    this.targetT = vehicle.progressT || 0;
    this.sampleCount = 180;
    this.positionSample = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.tangent = new THREE.Vector3();
    this.lateral = new THREE.Vector3();
  }

  update(dt, trackSpline) {
    if (!trackSpline || dt <= 0) return;

    // Reacquire the nearest point on the closed circuit so NPCs recover from
    // small collisions instead of continuing to chase a stale waypoint.
    let nearestT = this.vehicle.progressT;
    let nearestDistance = Infinity;
    for (let i = 0; i < this.sampleCount; i++) {
      const t = i / this.sampleCount;
      trackSpline.getPointAt(t, this.positionSample);
      const dx = this.positionSample.x - this.vehicle.position.x;
      const dz = this.positionSample.z - this.vehicle.position.z;
      const distance = dx * dx + dz * dz;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestT = t;
      }
    }

    const speed = Math.abs(this.vehicle.speed);
    const lookAhead = Math.min(28, Math.max(9, 8 + speed * 0.75));
    this.targetT = (nearestT + lookAhead / trackSpline.getLength()) % 1;
    trackSpline.getPointAt(this.targetT, this.target);
    trackSpline.getTangentAt(this.targetT, this.tangent).normalize();

    // Keep each NPC on its own lane rather than aiming at the track center.
    this.lateral.set(-this.tangent.z, 0, this.tangent.x).normalize();
    this.target.addScaledVector(this.lateral, this.laneOffset);

    const dx = this.target.x - this.vehicle.position.x;
    const dz = this.target.z - this.vehicle.position.z;
    const targetAngle = Math.atan2(dx, dz);
    let angleError = targetAngle - this.vehicle.heading;
    angleError = Math.atan2(Math.sin(angleError), Math.cos(angleError));

    const steerInput = THREE.MathUtils.clamp(angleError * 1.7, -1, 1);
    const turnDemand = Math.abs(angleError);
    const throttleInput = turnDemand > 1.05 ? 0.45 : turnDemand > 0.65 ? 0.72 : 0.94;
    const brakeInput = turnDemand > 1.25 ? 0.22 : 0;

    this.vehicle.progressT = nearestT;
    this.vehicle.update(dt, { steer: steerInput, throttle: throttleInput, brake: brakeInput }, null);
  }
}
