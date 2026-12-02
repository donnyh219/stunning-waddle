export class CollisionSystem {
  static resolve(player, aiList, barriers, mode) {
    const all = [player, ...aiList];

    // 1. Vehicle vs Barrier
    all.forEach(veh => {
      barriers.forEach(b => {
        if (veh.position.distanceTo(b.position) < b.radius) {
          const normal = new THREE.Vector3().subVectors(veh.position, b.position).normalize();
          veh.triggerCrash(Math.abs(veh.speed) / 10, normal, mode);
        }
      });
    });

    // 2. Vehicle vs Vehicle
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const v1 = all[i];
        const v2 = all[j];
        if (v1.position.distanceTo(v2.position) < 2.9) {
          const normal = new THREE.Vector3().subVectors(v1.position, v2.position).normalize();
          const impactSpeed = (Math.abs(v1.speed) + Math.abs(v2.speed)) / 2;
          v1.triggerCrash(impactSpeed / 10, normal, mode);
          v2.triggerCrash(impactSpeed / 10, normal.clone().negate(), mode);
        }
      }
    }
  }
}
