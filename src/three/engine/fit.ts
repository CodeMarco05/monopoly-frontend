// Puts loaded model files on top of each other, sized to the space there is.
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D } from "three";

export function fit(scenes: Object3D[], size: number, height = Infinity, tint?: string) {
  const owned: MeshStandardMaterial[] = [];
  const stack = new Group();
  let top = 0;
  for (const scene of scenes) {
    const part = scene.clone(true);
    const box = new Box3().setFromObject(part);
    part.position.y = top - (top ? box.min.y : 0);
    top = box.max.y + part.position.y;
    part.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      if (tint) {
        const material = (o.material as MeshStandardMaterial).clone();
        material.color.multiply(new Color(tint));
        o.material = material;
        owned.push(material);
      }
    });
    stack.add(part);
  }
  // Scale, and set it down centered.
  const box = new Box3().setFromObject(stack);
  const extent = box.getSize(new Vector3());
  const scale = Math.min(size / Math.max(extent.x, extent.z), height / extent.y);
  const center = box.getCenter(new Vector3());
  stack.position.set(-center.x, -box.min.y, -center.z);
  const object = new Group();
  object.add(stack);
  object.scale.setScalar(scale);
  return { object, owned };
}
