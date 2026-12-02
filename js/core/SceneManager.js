export class SceneManager {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) {
      throw new Error(`Scene container #${containerId} was not found`);
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8cb8ff);
    this.scene.fog = new THREE.FogExp2(0x8cb8ff, 0.0035);

    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 2000);
    this.camera.position.set(0, 35, 75);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    // Rendering above 1.5x device pixels is disproportionately costly on
    // phones and can present as stuttering during otherwise smooth steering.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.initLights();
    this.initEnvironment();

    window.addEventListener('resize', () => this.onWindowResize());
  }

  initLights() {
    const ambient = new THREE.HemisphereLight(0xffffff, 0x444455, 0.75);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffaed, 1.25);
    sun.position.set(120, 220, 120);
    sun.castShadow = true;
    const shadowSize = window.matchMedia('(pointer: coarse)').matches ? 512 : 1024;
    sun.shadow.mapSize.width = shadowSize;
    sun.shadow.mapSize.height = shadowSize;
    sun.shadow.camera.left = -250;
    sun.shadow.camera.right = 250;
    sun.shadow.camera.top = 250;
    sun.shadow.camera.bottom = -250;
    this.scene.add(sun);
  }

  initEnvironment() {
    const groundGeo = new THREE.PlaneGeometry(3500, 3500);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2e3d24, roughness: 0.95 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  onWindowResize() {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
