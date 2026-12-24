// The sea around the block: its colours, the light from above, and how dark it gets deeper down.
import * as THREE from 'three';
import { Script, scene } from 'spritez';

// Colours for every zone, from the surface to the abyss. `sun` and `lamp` are how strong the light from above and the light at the camera are.
const LOOKS = {
  sunlight: { top: '#7fdfe6', middle: '#1b86a6', low: '#083a5c', sun: 1.15, lamp: 0.3, sky: 0.75, rays: 0.6, deep: '#0a3f5c', pale: '#5fb4c9' },
  twilight: { top: '#3c96bf', middle: '#0f4f7a', low: '#061a36', sun: 0.95, lamp: 0.4, sky: 0.6, rays: 0.45, deep: '#092c4a', pale: '#4a93b8' },
  midnight: { top: '#1b4a78', middle: '#092646', low: '#030a1a', sun: 0.65, lamp: 0.55, sky: 0.42, rays: 0.22, deep: '#0a2245', pale: '#46749f' },
  abyss: { top: '#1a2450', middle: '#090f2a', low: '#010208', sun: 0.45, lamp: 0.65, sky: 0.32, rays: 0.08, deep: '#111741', pale: '#5c66a8' },
};

const VERTEX = 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }';
const FRAGMENT = `
  uniform vec3 top, middle, low; uniform float now, rays, calm; varying vec3 vWay;
  float hash( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
  // Goes up and down at random, and begins again after "many" steps, so that it closes to a circle without a seam
  float wave( float x, float many ) { float i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( hash( mod( i, many ) ), hash( mod( i + 1.0, many ) ), f ); }
  void main() {
    vec3 way = normalize( vWay );
    float up = way.y;
    vec3 c = mix( low, middle, smoothstep( -0.75, 0.25, up ) );
    c = mix( c, top, pow( smoothstep( 0.05, 1.0, up ), 1.6 ) );
    // Beams of light that fan out from the bright spot above
    vec3 sun = normalize( vec3( -0.35, 1.0, 0.25 ) ), side = normalize( cross( sun, vec3( 0.0, 0.0, 1.0 ) ) ), other = cross( sun, side );
    float turn = atan( dot( way, other ), dot( way, side ) ) / 6.2831853 + 0.5, near = dot( way, sun );
    float beam = wave( turn * 34.0 + now * 0.12, 34.0 ) * wave( turn * 55.0 - now * 0.17, 55.0 );
    c += top * rays * beam * smoothstep( -0.25, 0.8, near ) * ( 1.0 - smoothstep( 0.6, 0.97, near ) ) * 1.3;   // they fade before they all meet in one point
    c += top * rays * pow( max( near, 0.0 ), 14.0 ) * 0.9;
    c *= 1.0 - calm * smoothstep( 0.25, 0.9, up );   // not too bright from below, or you could not read the numbers
    gl_FragColor = vec4( c, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export default class Water extends Script {
  static props = {
    change: 1.6,   // seconds it takes to dive to another zone
    calm: 0.55,    // how much darker the surface is when you look up from below (0 to 1)
  };

  start() {
    this.uniforms = { top: { value: new THREE.Color() }, middle: { value: new THREE.Color() }, low: { value: new THREE.Color() }, now: { value: 0 }, rays: { value: 0 }, calm: { value: this.calm } };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.BackSide, depthWrite: false }));
    ball.frustumCulled = false;
    ball.renderOrder = -10;
    ball.userData.noShade = true;
    ball.raycast = () => {};
    this.object.node.add(ball);
    this.sun = scene.find('Sun');
    this.lamp = scene.find('Lamp');
    this.block = scene.find('Block').getScript('block');
  }

  /** To another zone: slowly, except at the very beginning. */
  dive(zone) {
    const first = !this.goal;
    this.goal = LOOKS[zone];
    if (first) this.blend(1);
  }

  /** Everything goes a part of the way to what the zone should look like. */
  blend(k) {
    const { goal, uniforms } = this, to = (c, color) => c.lerp(new THREE.Color(color), k);
    for (const name of ['top', 'middle', 'low']) to(uniforms[name].value, goal[name]);
    uniforms.rays.value += (goal.rays - uniforms.rays.value) * k;
    to(this.block.ice.iceDeep.value, goal.deep);
    to(this.block.ice.icePale.value, goal.pale);
    to(this.block.ice.iceRim.value, goal.middle);
    to(this.block.ice.iceWater.value, goal.middle);
    this.block.ice.iceRays.value.copy(uniforms.top.value).multiplyScalar(uniforms.rays.value * 0.5);
    const light = (o) => o?.node.userData.parts.light ?? null;
    this.sunLight ??= light(this.sun); this.lampLight ??= light(this.lamp);
    if (this.sunLight) this.sunLight.intensity += (goal.sun * 2.6 - this.sunLight.intensity) * k;
    if (this.lampLight) this.lampLight.intensity += (goal.lamp * 2.6 - this.lampLight.intensity) * k;
    scene.three.environmentIntensity += (goal.sky - scene.three.environmentIntensity) * k;
  }

  update(dt) {
    this.uniforms.now.value += dt;
    this.blend(1 - Math.exp(-dt * 3 / this.change));
  }
}
