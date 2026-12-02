export class TrackBuilder {
  static build(scene, trackConfig) {
    if (!trackConfig?.points?.length) throw new Error('Track configuration has no control points');

    const controlPoints = trackConfig.points.map(point => new THREE.Vector3(point[0] * 3, 0.18, point[1] * 3));
    const spline = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal');
    const points = spline.getSpacedPoints(450);
    // A closed spline samples its start point again at the end. Connect the last
    // unique sample to the first below, avoiding a zero-length final segment.
    if (points.length > 1 && points[0].distanceToSquared(points[points.length - 1]) < 0.0001) points.pop();

    const trackWidth = 28;
    const positions = [];
    const indices = [];

    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const next = points[(i + 1) % points.length];
      const forward = new THREE.Vector3().subVectors(next, point).normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
      const left = point.clone().addScaledVector(right, -trackWidth / 2);
      const rightEdge = point.clone().addScaledVector(right, trackWidth / 2);
      positions.push(left.x, left.y, left.z, rightEdge.x, rightEdge.y, rightEdge.z);

      const row = i * 2;
      const nextRow = ((i + 1) % points.length) * 2;
      indices.push(row, row + 1, nextRow, row + 1, nextRow + 1, nextRow);
    }

    const roadGeometry = new THREE.BufferGeometry();
    roadGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeometry.setIndex(indices);
    roadGeometry.computeVertexNormals();
    roadGeometry.computeBoundingSphere();

    // Basic material and double-sided rendering keep the surface visible even
    // if normals or device lighting differ between browsers.
    const road = new THREE.Mesh(roadGeometry, new THREE.MeshBasicMaterial({
      color: 0x4b4f56,
      side: THREE.DoubleSide
    }));
    road.renderOrder = 2;
    road.frustumCulled = false;
    scene.add(road);

    // Add clear yellow borders so the track can be distinguished from the grass.
    const edgeMeshes = [];
    const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const edgePositions = [];
      const edgeIndices = [];
      for (let i = 0; i < points.length; i++) {
        const point = points[i];
        const next = points[(i + 1) % points.length];
        const forward = new THREE.Vector3().subVectors(next, point).normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
        const center = point.clone().addScaledVector(right, side * (trackWidth / 2 - 0.65));
        const inner = center.clone().addScaledVector(right, -side * 0.25);
        const outer = center.clone().addScaledVector(right, side * 0.25);
        inner.y = outer.y = 0.24;
        edgePositions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z);

        const row = i * 2;
        const nextRow = ((i + 1) % points.length) * 2;
        edgeIndices.push(row, row + 1, nextRow, row + 1, nextRow + 1, nextRow);
      }

      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
      edgeGeometry.setIndex(edgeIndices);
      edgeGeometry.computeVertexNormals();
      edgeGeometry.computeBoundingSphere();
      const edgeMesh = new THREE.Mesh(edgeGeometry, edgeMaterial);
      edgeMesh.renderOrder = 3;
      edgeMesh.frustumCulled = false;
      scene.add(edgeMesh);
      edgeMeshes.push(edgeMesh);
    }

    const barriers = [];
    const barrierGeometry = new THREE.BoxGeometry(1.2, 1.2, 6);
    const barrierMaterial = new THREE.MeshBasicMaterial({ color: 0xcc2929 });
    for (let i = 0; i < points.length; i += 6) {
      const point = points[i];
      const next = points[(i + 1) % points.length];
      const forward = new THREE.Vector3().subVectors(next, point).normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
      [-1, 1].forEach(side => {
        const barrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
        barrier.position.copy(point).addScaledVector(right, side * (trackWidth / 2 + 1));
        barrier.position.y = 0.7;
        barrier.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
        scene.add(barrier);
        barriers.push({ position: barrier.position, radius: 2.6, mesh: barrier });
      });
    }

    return { spline, mesh: road, edgeMeshes, barriers, barrierGeometry, barrierMaterial };
  }
}
