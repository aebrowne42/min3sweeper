// An old sea mine: an iron ball with horns.
import * as THREE from 'three';

/** Puts shapes together into one, so that all mines can be drawn in one go. `glow` says which parts light up. */
function join(parts) {
  const position = [], normal = [], glow = [];
  for (const { shape, at, lit } of parts) {
    const g = shape.toNonIndexed().applyMatrix4(at);
    position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) glow.push(lit ? 1 : 0);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
  return out;
}

export function mineShape() {
  const parts = [{ shape: new THREE.SphereGeometry(0.3, 24, 16), at: new THREE.Matrix4() }], up = new THREE.Vector3(0, 1, 0);
  parts.push({ shape: new THREE.TorusGeometry(0.3, 0.018, 6, 32), at: new THREE.Matrix4().makeRotationX(Math.PI / 2) });
  // Horns: one on top, one below, and three rings of them in between
  const ways = [[0, 1, 0], [0, -1, 0]];
  for (const [high, count, turn] of [[0.62, 5, 0], [0, 6, 0.5], [-0.62, 5, 0.5]]) for (let i = 0; i < count; i++) {
    const a = ((i + turn) / count) * Math.PI * 2, wide = Math.sqrt(1 - high * high);
    ways.push([Math.cos(a) * wide, high, Math.sin(a) * wide]);
  }
  for (const w of ways) {
    const way = new THREE.Vector3(...w), turned = new THREE.Quaternion().setFromUnitVectors(up, way), one = new THREE.Vector3(1, 1, 1);
    parts.push({ shape: new THREE.CylinderGeometry(0.032, 0.05, 0.1, 10), at: new THREE.Matrix4().compose(way.clone().multiplyScalar(0.34), turned, one) });
    parts.push({ shape: new THREE.SphereGeometry(0.034, 10, 6), at: new THREE.Matrix4().compose(way.clone().multiplyScalar(0.395), turned, one), lit: true });
  }
  return join(parts);
}

export function mineMaterial() {
  const material = new THREE.MeshStandardMaterial({ color: '#39434a', roughness: 0.5, metalness: 0.65 });
  material.userData.light = { value: new THREE.Color('#ff3b1e') };
  const engine = THREE.MeshStandardMaterial.prototype.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    shader.uniforms.light = material.userData.light;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute float glow; varying float vGlow;\nvoid main() {\n vGlow = glow;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 light; varying float vGlow;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += light * vGlow;');
    engine.call(this, shader, renderer);
  };
  return material;
}
