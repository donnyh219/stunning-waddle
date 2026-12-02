export class AIController {
  constructor(vehicle) {
    this.vehicle = vehicle;
    this.targetT = 0.05;
  }

  update(dt, trackSpline) {
    if (!trackSpline) return;

    // Pick dynamic waypoint ahead on track
    this.targetT = (this.vehicle.progressT + 0.03) % 1.0;
    const target = trackSpline.getPointAt(this.targetT);

    const delta = target.clone().sub(this.vehicle.position);
    const targetAngle = Math.atan2(delta.x, delta.z);

    let steerDiff = targetAngle - this.vehicle.heading;
    while (steerDiff > Math.PI) steerDiff -= Math.PI * 2;
    while (steerDiff < -Math.PI) steerDiff += Math.PI * 2;

    const steerInput = Math.max(-1, Math.min(1, steerDiff * 2.8));
    const brakeInput = Math.abs(steerInput) > 0.65 ? 0.35 : 0;
    const throttleInput = Math.abs(steerInput) > 0.85 ? 0.4 : 0.92;

    this.vehicle.update(dt, { steer: steerInput, throttle: throttleInput, brake: brakeInput }, trackSpline);
  }
}
