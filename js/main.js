// Remove track edge meshes as well as the road surface when restarting a race.
      this.trackData.edgeMeshes?.forEach(mesh => this.sceneManager.scene.remove(mesh));
