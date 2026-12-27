// The numbers that float where a cube was. They always turn toward the camera.
import * as THREE from 'three';

// From cold to hot: the more mines, the hotter.
const COLORS = ['#ffffff', '#a8e4ff', '#5ff08a', '#ffdf3d', '#ff9a26', '#ff5a33', '#ff4584', '#d65cff', '#a284ff'];
export const colorOf = (n) => COLORS[Math.min(Math.max(n, 0), COLORS.length - 1)];

const DONE = 27, WRONG = 28;   // the two signs that are not numbers
const ACROSS = 8, DOWN = 4, CELL = 192;

/** One picture with all numbers on it: red where a number is, green where its dark edge is. */
function sheet(font) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = ACROSS * CELL; canvas.height = DOWN * CELL;
  g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = g.lineCap = 'round';
  g.globalCompositeOperation = 'lighter';
  for (let n = 0; n <= WRONG; n++) {
    const x = (n % ACROSS + 0.5) * CELL, y = (Math.floor(n / ACROSS) + 0.5) * CELL;
    const draw = (stroke, color) => {
      g.strokeStyle = g.fillStyle = color; g.lineWidth = stroke;
      if (n === DONE) {   // a tick
        g.lineWidth = stroke + 20; g.beginPath(); g.moveTo(x - 38, y + 4); g.lineTo(x - 10, y + 32); g.lineTo(x + 42, y - 32); g.stroke();
        return;
      }
      const text = n === WRONG ? '!' : String(n);
      g.font = `700 ${n > 9 && n !== WRONG ? 104 : 138}px ${font}`;
      const m = g.measureText(text), low = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      if (stroke) g.strokeText(text, x, low); else g.fillText(text, x, low);
    };
    draw(26, '#00ff00'); draw(0, '#ff0000');
  }
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

const VERTEX = `
  attribute vec4 spot, tint; attribute vec2 sign_;   // spot: where, and how big; tint: colour, and how visible; sign_: which picture, and how far up and to the right
  varying vec2 vAt, vCorner; varying vec4 vTint;
  void main() {
    vCorner = position.xy; vTint = tint;
    vAt = vec2( mod( sign_.x, ${ACROSS}.0 ) + 0.5 + position.x * 0.98, ${DOWN}.0 - floor( sign_.x / ${ACROSS}.0 ) - 0.5 + position.y * 0.98 ) / vec2( ${ACROSS}.0, ${DOWN}.0 );
    vec4 p = viewMatrix * vec4( spot.xyz, 1.0 );
    p.xy += position.xy * spot.w + sign_.y;
    gl_Position = projectionMatrix * p;
  }`;
const FRAGMENT = `
  uniform sampler2D map; uniform float halo;
  varying vec2 vAt, vCorner; varying vec4 vTint;
  void main() {
    vec4 t = texture2D( map, vAt );
    float body = t.r, edge = max( t.g, t.r ), shine = halo * pow( max( 0.0, 1.0 - length( vCorner ) * 2.0 ), 2.0 );
    vec3 c = mix( vTint.rgb * 0.04, vTint.rgb, body );
    float cover = edge * 0.92;
    gl_FragColor = vec4( linearToOutputTexel( vec4( c, 1.0 ) ).rgb * cover * vTint.a + vTint.rgb * shine * vTint.a * ( 1.0 - cover ), cover * vTint.a );
  }`;

/** Draws a list of { x, y, z, sign, color, size, alpha, shift } in one go. `shift` moves it to the upper right, for a small sign next to a number. */
export class Numbers {
  constructor(parent, most, font = '"Segoe UI", system-ui, sans-serif') {
    const g = this.shape = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, size] of [['spot', 4], ['tint', 4], ['sign_', 2]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { map: { value: sheet(font) }, halo: { value: 0.16 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.raycast = () => {};
    parent.add(this.mesh);
    this.color = new THREE.Color();
  }

  static DONE = DONE;
  static WRONG = WRONG;

  /** `eye` is where the camera is. The ones far away are drawn first, so that near ones cover them. */
  draw(list, eye) {
    for (const n of list) n.far = (n.x - eye.x) ** 2 + (n.y - eye.y) ** 2 + (n.z - eye.z) ** 2;
    list.sort((a, b) => b.far - a.far);
    const { spot, tint, sign_ } = this.shape.attributes;
    list.forEach((n, i) => {
      this.color.set(n.color);
      spot.setXYZW(i, n.x, n.y, n.z, n.size);
      tint.setXYZW(i, this.color.r, this.color.g, this.color.b, n.alpha);
      sign_.setXY(i, n.sign, n.shift ?? 0);
    });
    this.shape.instanceCount = list.length;
    for (const a of [spot, tint, sign_]) a.needsUpdate = true;
  }
}
