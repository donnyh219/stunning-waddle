export class CarMeshBuilder {
  static build(colorHex) {
    const root = new THREE.Group();

    // Chassis Base
    const bodyGeo = new THREE.BoxGeometry(2.1, 0.72, 4.6, 6, 4, 8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      roughness: 0.25,
      metalness: 0.65
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    root.add(body);

    // Cabin Greenhouse
    const cabinGeo = new THREE.BoxGeometry(1.68, 0.58, 2.2);
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x111620, roughness: 0.1, metalness: 0.9 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.18, -0.2);
    root.add(cabin);

    // Wheels
    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 18);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.85 });

    const wheelOffsets = [
      [-1.02, 0.42, 1.4], [1.02, 0.42, 1.4],   // Front L, R
      [-1.02, 0.42, -1.4], [1.02, 0.42, -1.4]  // Rear L, R
    ];

    wheelOffsets.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(...pos);
      wheel.castShadow = true;
      root.add(wheel);
      wheels.push(wheel);
    });

    return { root, body, wheels };
  }
}
