export class TrackBuilder {
  static build(scene, trackConfig) {
    const rawPts = trackConfig.points.map(p => new THREE.Vector3(p[0] * 3, 0.25, p[1] * 3));
    const spline = new THREE.CatmullRomCurve3(rawPts, true, 'centripetal');

    const segments = 450;
    const trackWidth = 28;
    const vertices = [];
    const uvs = [];
    const indices = [];
    const points = spline.getSpacedPoints(segments);

    // getSpacedPoints includes the closed curve's endpoint; omit it because the
    // final segment below explicitly connects the last row back to the first.
    if (points.length > 1 && points[0].distanceToSquared(points[points.length - 1]) < 0.0001) {
      points.pop();
    }

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const next = points[(i + 1) % points.length];
      const forward = new THREE.Vector3().subVectors(next, pt).normalize();
      const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
      const halfWidth = trackWidth / 2;
      const leftEdge = pt.clone().addScaledVector(right, -halfWidth);
      const rightEdge = pt.clone().addScaledVector(right, halfWidth);

      vertices.push(leftEdge.x, leftEdge.y, leftEdge.z, rightEdge.x, rightEdge.y, rightEdge.z);
      const v = (i / points.length) * 60;
      uvs.push(0, v, 1, v);

      const nextIndex = (i + 1) % points.length;
      const row1 = i * 2;
      const row2 = nextIndex * 2;
      indices.push(row1, row1 + 1, row2, row1 + 1, row2 + 1, row2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    // Use an unlit, high-contrast road material so the track stays visible
    // regardless of device lighting/shadow support or scene exposure.
    const mat = new THREE.MeshBasicMaterial({
      color: 0x55585e,
      side: THREE.DoubleSide
    });
    const trackMesh = new THREE.Mesh(geo, mat);
    trackMesh.renderOrder = 1;
    trackMesh.frustumCulled = false;
    scene.add(trackMesh);

    // Add bright edge lines to make the road outline unmistakable.
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide });
    const edgeMeshes = [];
    [-1, 1].forEach(side => {
      const edgeVertices = [];
      const edgeIndices = [];
      const edgeOffset = trackWidth / 2 - 0.8;
      const edgeWidth = 0.35;

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        const next = points[(i + 1) % points.length];
        const forward = new THREE.Vector3().subVectors(next, pt).normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
        const center = pt.clone().addScaledVector(right, side * edgeOffset);
        const inner = center.clone().addScaledVector(right, -side * edgeWidth / 2);
        const outer = center.clone().addScaledVector(right, side * edgeWidth / 2);
        inner.y = outer.y = 0.29;
        edgeVertices.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z);

        const nextIndex = (i + 1) % points.length;
        const row1 = i * 2;
        const row2 = nextIndex * 2;
        edgeIndices.push(row1, row1 + 1, row2, row1 + 1, row2 + 1, row2);
      }

      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3));
      edgeGeo.setIndex(edgeIndices);
      edgeGeo.computeVertexNormals();
      edgeGeo.computeBoundingSphere();
      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      edgeMesh.renderOrder = 2;
      edgeMesh.frustumCulled = false;
      scene.add(edgeMesh);
      edgeMeshes.push(edgeMesh);
    });

    // Build perimeter barriers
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
        barrier.castShadow = true;
        scene.add(barrier);
        barriers.push({ position: barrier.position, radius: 2.6, mesh: barrier });
      });
    }

    return { spline, mesh: trackMesh, edgeMeshes, barriers, barrierGeometry: barrierGeo, barrierMaterial: barrierMat };
  }
}
