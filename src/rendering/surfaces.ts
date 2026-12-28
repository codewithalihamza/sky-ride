import * as THREE from 'three';
import deckAlbedo from '../assets/surfaces/deck-albedo.webp';
import deckNormal from '../assets/surfaces/deck-normal.webp';
import deckOrm from '../assets/surfaces/deck-orm.webp';
import facadeAlbedo from '../assets/surfaces/facade-albedo.webp';
import facadeNormal from '../assets/surfaces/facade-normal.webp';
import facadeOrm from '../assets/surfaces/facade-orm.webp';
import groundAlbedo from '../assets/surfaces/ground-albedo.webp';
import groundNormal from '../assets/surfaces/ground-normal.webp';
import groundOrm from '../assets/surfaces/ground-orm.webp';

const SOURCES = {
  deck: [deckAlbedo, deckNormal, deckOrm],
  facade: [facadeAlbedo, facadeNormal, facadeOrm],
  ground: [groundAlbedo, groundNormal, groundOrm],
} as const;
type Surface = keyof typeof SOURCES;

export class SurfaceMaps {
  private readonly loader = new THREE.TextureLoader();
  private readonly textures = new Map<Surface, THREE.Texture[]>();
  private readonly materials = new Set<THREE.MeshStandardMaterial>();
  private detail = true;

  apply(material: THREE.MeshStandardMaterial, surface: Surface): void {
    material.userData.surfaceMaps = surface;
    this.materials.add(material);
    this.bind(material, surface);
  }

  release(material: THREE.Material): void {
    if (material instanceof THREE.MeshStandardMaterial)
      this.materials.delete(material);
  }

  setDetail(detail: boolean): void {
    if (detail === this.detail) return;
    this.detail = detail;
    for (const material of this.materials)
      this.bind(material, material.userData.surfaceMaps as Surface);
  }

  private bind(material: THREE.MeshStandardMaterial, surface: Surface): void {
    let maps = this.textures.get(surface);
    if (!maps) {
      maps = SOURCES[surface].map((source, index) => {
        const texture = this.loader.load(source);
        texture.colorSpace =
          index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        texture.userData.sharedSurface = true;
        return texture;
      });
      this.textures.set(surface, maps);
    }
    const [map, normal, orm] = maps;
    material.map = map;
    material.normalMap = this.detail ? normal : null;
    material.normalScale.setScalar(surface === 'deck' ? 0.34 : 0.49);
    material.aoMap = this.detail ? orm : null;
    material.aoMapIntensity = 0.72;
    material.roughnessMap = this.detail ? orm : null;
    material.metalnessMap = this.detail ? orm : null;
    material.needsUpdate = true;
  }

  dispose(): void {
    for (const maps of this.textures.values())
      for (const texture of maps) texture.dispose();
    this.textures.clear();
    this.materials.clear();
  }
}
