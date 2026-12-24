// What a cube of ice looks like. This part runs on the graphics card, once for every dot on the screen, so it is written in its own language (GLSL).
// All cubes are drawn in one go. What is different about each one comes in as `look`: marked, lit up, alarm, and a random number.
import * as THREE from 'three';

/** A cube with rounded edges, 1 wide. */
export function roundedCube(round = 0.075, parts = 2) {
  // Three's box has its points at equal distances. Here they are moved: some to the round edges, the rest is one flat piece.
  const count = parts * 2 + 1, box = new THREE.BoxGeometry(1, 1, 1, count, count, count), flat = 0.5 - round;
  const { position, normal } = box.attributes, p = new THREE.Vector3(), core = new THREE.Vector3();
  const move = (v) => {
    const n = Math.round((v + 0.5) * count) - (v > 0 ? parts + 1 : parts);   // how many points away from the flat piece
    return Math.sign(v) * (flat + round * Math.tan((Math.abs(n) / parts) * Math.PI / 4));
  };
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).set(move(p.x), move(p.y), move(p.z));
    core.copy(p).clampScalar(-flat, flat);
    p.sub(core).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    position.setXYZ(i, core.x + p.x * round, core.y + p.y * round, core.z + p.z * round);
  }
  return box;
}

/** A small cloud of random values that repeats itself, for cracks and murk inside the ice. */
function cloud(size = 16) {
  const data = new Uint8Array(size ** 3 * 4).map(() => Math.random() * 256);
  const t = new THREE.Data3DTexture(data, size, size, size);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Every name here begins with "ice", so that it cannot get in the way of names that Spritez or three.js use.
const VERTEX_TOP = `
  attribute vec4 look;
  varying vec4 iceLook; varying vec3 iceIn, iceAt, iceWay;`;
const VERTEX = `
  iceLook = look; iceIn = position;
  iceAt = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz;
  iceWay = mat3( modelMatrix ) * mat3( instanceMatrix ) * normal;`;

const FRAGMENT_TOP = `
  uniform highp sampler3D iceAround, iceCloud; uniform vec3 iceCorner, iceSpan, iceDeep, icePale, iceRim, iceMark, iceLit, iceWater, iceRays; uniform vec4 iceFade; uniform float iceNow, iceNumberLight;
  varying vec4 iceLook; varying vec3 iceIn, iceAt, iceWay;

  // Smooth clouds, as wide as a third of a cube
  float iceMurk( vec3 p ) {
    p *= 3.0; vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    vec4 c = texture( iceCloud, ( i + f + 0.5 ) / 16.0 );
    return c.r;
  }
  // Cracks are where two clouds are just as thick: thin crooked sheets inside the cube
  float iceCrack( vec3 p, float thin ) {
    vec3 q = p + 0.12 * vec3( iceMurk( p * 2.1 ), iceMurk( p * 2.1 + 5.0 ), iceMurk( p * 2.1 + 9.0 ) );
    float d = abs( iceMurk( q * 0.62 + 3.0 ) - iceMurk( q * 0.62 + 11.0 ) );
    return ( 1.0 - smoothstep( 0.0, thin, d ) ) * smoothstep( 0.35, 0.75, iceMurk( p * 0.8 + 7.0 ) );
  }
  // A little flag, drawn with simple shapes: 1 inside, 0 outside
  float iceFlag( vec2 p ) {
    float soft = max( length( dFdx( p ) ), length( dFdy( p ) ) ) * 0.8;
    vec2 pole = abs( p - vec2( -0.13, 0.0 ) ) - vec2( 0.028, 0.29 ), foot = abs( p - vec2( -0.13, -0.27 ) ) - vec2( 0.13, 0.03 );
    float d = min( max( pole.x, pole.y ), max( foot.x, foot.y ) );
    vec2 c = p - vec2( -0.13, 0.13 );
    d = min( d, max( -c.x, ( abs( c.y ) - 0.16 * ( 1.0 - c.x / 0.36 ) ) * 0.91 ) );
    return 1.0 - smoothstep( -soft, soft, d );
  }`;

// The colour of the ice itself
const COLOR = `
  vec3 iceN = normalize( iceWay ), iceEye = normalize( cameraPosition - iceAt );
  float iceFacing = max( dot( iceN, iceEye ), 0.0 );
  // What is next to this spot, and what is behind that: ice in 'a', the light of a number in 'rgb'
  vec4 iceNext = texture( iceAround, ( iceAt + iceN * 0.55 - iceCorner ) / iceSpan ), iceThen = texture( iceAround, ( iceAt + iceN * 1.5 - iceCorner ) / iceSpan );
  float iceOpen = ( 1.0 - iceNext.a * 0.8 ) * ( 1.0 - iceThen.a * 0.45 );
  // Look a little way into the cube, at three depths
  vec3 iceDown = - normalize( mix( iceN, iceEye, 0.55 ) ), iceSpot = iceIn + iceLook.w * vec3( 91.0, 57.0, 33.0 );
  float iceMist = iceMurk( iceSpot * 0.9 + iceDown * 0.15 ) * 0.6 + iceMurk( iceSpot * 1.9 + iceDown * 0.4 ) * 0.4;
  float iceLines = iceCrack( iceSpot + iceDown * 0.02, 0.035 ) * 0.8 + iceCrack( iceSpot + iceDown * 0.16 + 2.0, 0.07 ) * 0.4 + iceCrack( iceSpot + iceDown * 0.32 + 4.0, 0.12 ) * 0.22;
  vec3 iceA = abs( iceIn );
  float iceEdge = smoothstep( 0.385, 0.475, max( min( iceA.x, iceA.y ), min( max( iceA.x, iceA.y ), iceA.z ) ) );   // 1 on the edges of the cube
  vec3 iceColor = mix( iceDeep, icePale, clamp( iceMist * 0.55 - 0.1 + iceLines * 0.6 + iceEdge * 0.5 + iceLook.w * 0.1, 0.0, 1.0 ) );
  // Marked: a warm colour, with a flag on every side
  vec2 iceFace = iceA.y > max( iceA.x, iceA.z ) ? iceIn.xz * vec2( 1.0, - sign( iceIn.y ) ) : iceA.x > iceA.z ? vec2( - sign( iceIn.x ) * iceIn.z, iceIn.y ) : vec2( sign( iceIn.z ) * iceIn.x, iceIn.y );
  float iceSign = iceFlag( iceFace * 1.05 ) * iceLook.x;
  iceColor = mix( iceColor, iceMark * ( 0.6 + iceMist * 0.5 + iceEdge * 0.35 ), iceLook.x );
  diffuseColor.rgb = mix( iceColor, vec3( 1.0 ), iceSign );`;

// Light that comes from the ice: numbers that shine on it, a pale rim, and what the player points at
const LIGHT = `
  vec3 iceNumbers = ( iceNext.rgb * iceNext.rgb + iceThen.rgb * iceThen.rgb * 0.3 ) * iceNumberLight * ( 1.0 - iceLook.x * 0.8 );
  totalEmissiveRadiance += iceNumbers * ( 0.12 + diffuseColor.rgb * 0.9 );
  totalEmissiveRadiance += iceRim * pow( 1.0 - iceFacing, 3.0 ) * iceOpen * ( 1.0 - iceLook.x );
  // Light that comes down through the waves draws bright moving lines on everything that faces up
  vec3 iceWave = vec3( iceAt.x * 0.55 + iceNow * 0.05, iceNow * 0.07, iceAt.z * 0.55 );
  float iceSpark = pow( 1.0 - abs( iceMurk( iceWave ) - iceMurk( iceWave * 1.3 + 6.0 ) ), 14.0 );
  totalEmissiveRadiance += iceRays * iceSpark * max( iceN.y, 0.0 ) * iceOpen * ( 1.0 - iceLook.x );
  totalEmissiveRadiance += iceMark * iceLook.x * 0.22 + vec3( 1.0 ) * iceSign * 0.5;
  totalEmissiveRadiance += iceLit * iceLook.y * ( 0.1 + iceEdge * 0.8 + pow( 1.0 - iceFacing, 2.0 ) * 0.25 );
  totalEmissiveRadiance += vec3( 1.0, 0.1, 0.04 ) * iceLook.z;`;

export function iceMaterial() {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0 });
  const uniforms = {
    iceAround: { value: null }, iceCorner: { value: new THREE.Vector3() }, iceSpan: { value: new THREE.Vector3(1, 1, 1) },
    iceCloud: { value: cloud() }, iceNow: { value: 0 }, iceNumberLight: { value: 0.7 },
    iceDeep: { value: new THREE.Color('#0d3a52') }, icePale: { value: new THREE.Color('#7fc4d8') }, iceRim: { value: new THREE.Color('#4fa6c4') },
    iceMark: { value: new THREE.Color('#ff4d1f') }, iceLit: { value: new THREE.Color('#fff2c4') }, iceRays: { value: new THREE.Color() },
    iceWater: { value: new THREE.Color('#0a3050') }, iceFade: { value: new THREE.Vector4(10, 30, 0.6, 0) },   // far cubes fade into the water: from, to, how much
  };
  const engine = THREE.MeshStandardMaterial.prototype.onBeforeCompile;   // what Spritez itself does with every material
  material.onBeforeCompile = function (shader, renderer) {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', `${VERTEX_TOP}\nvoid main() {`).replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX}`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${FRAGMENT_TOP}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${COLOR}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, 0.6, max( iceEdge * 0.6, iceMist * 0.35 ) );')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIGHT}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= iceOpen; reflectedLight.indirectSpecular *= iceOpen;'
        + ' reflectedLight.directSpecular = min( reflectedLight.directSpecular * 0.6, vec3( 0.2 ) );')   // the sun may glint, but a cube never turns white, because white means: this one
      .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, iceWater, smoothstep( iceFade.x, iceFade.y, distance( cameraPosition, iceAt ) ) * iceFade.z );\n#include <opaque_fragment>');
    engine.call(this, shader, renderer);
  };
  return { material, uniforms };
}
