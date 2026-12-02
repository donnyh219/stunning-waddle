export class TrackBuilder {
  static build(scene, trackConfig) {
    const rawPts = trackConfig.points.map(p => new THREE.Vector3(p[0] * 3, 0.1, p[1] * 3));
    const spline = new THREE.CatmullRomCurve3(rawPts, true, 'centripetal');

    const segments = 450;
    const trackWidth = 18;
    const vertices = [];
    const uvs = [];
    const indices = [];

    const points = spline.getSpacedPoints(segments);

    for (let i = 0; i <= segments; i++) {
      const pt = points[i % segments];
      const next = points[(i + 1) % segments];
      const forward = new THREE.Vector3().subVectors(next, pt).normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();

      const leftEdge = new THREE.Vector3().addVectors(pt, right.clone().multiplyScalar(-trackWidth / 2));
      const rightEdge = new THREE.Vector3().addVectors(pt, right.clone().multiplyScalar(trackWidth / 2));

      vertices.push(leftEdge.x, leftEdge.y, leftEdge.z);
      vertices.push(rightEdge.x, rightEdge.y, rightEdge.z);

      const v = (i / segments) * 60;
      uvs.push(0, v, 1, v);

      if (i < segments) {
        const row1 = i * 2;
        const row2 = (i + 1) * 2;
        indices.push(row1, row2, row1 + 1);
        indices.push(row1 + 1, row2, row2 + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({ color: 0x242426, roughness: 0.85 });
    const trackMesh = new THREE.Mesh(geo, mat);
    trackMesh.receiveShadow = true;
    scene.add(trackMesh);

    // Build Perimeter Barriers
    const barriers = [];
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xcc2929, roughness: 0.4 });
    const barrierGeo = new THREE.BoxGeometry(1.2, 1.2, 6);

    for (let i = 0; i < points.length; i += 6) {
      const pt = points[i];
      const next = points[(i + 1) % points.length];
      const forward = new THREE.Vector3().subVectors(next, pt).normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();

      [-1, 1].forEach(side => {
        const barrier = new THREE.Mesh(barrierGeo, barrierMat);
        barrier.position.copy(pt).add(right.clone().multiplyScalar(side * (trackWidth / 2 + 1)));
        barrier.position.y = 0.6;
        barrier.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
        scene.add(barrier);
        barriers.push({ position: barrier.position, radius: 2.6, mesh: barrier });
      });
    }

    return { spline, mesh: trackMesh, barriers };
  }
}
