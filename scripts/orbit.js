// The camera. It circles around a spot, always smoothly.
import * as THREE from 'three';
import { Script, clamp } from 'spritez';

export default class Orbit extends Script {
  static props = {
    dragSpeed: 0.32,   // degrees for every pixel the mouse moves
    keySpeed: 110,     // degrees per second with the keys
    zoomStep: 1.13,    // how much one click of the wheel zooms
    smooth: 11,        // higher is snappier, lower is softer
  };

  start() {
    this.goal = { yaw: 34, pitch: 24, distance: 14, side: 0, at: new THREE.Vector3() };   // side: how far the block moves over, as part of the distance
    this.now = { ...this.goal, at: this.goal.at.clone() };
    this.nearest = 4;
    this.farthest = 40;
    this.shaking = 0;
    this.lens = this.object.node.children.find((c) => c.isCamera);
  }

  /** Looks at something of this size, from as far away as is needed to see all of it. `covered`: so many pixels at the left are behind a menu. */
  frame(radius, covered = 0) {
    const lens = Math.tan((this.lens.fov / 2) * Math.PI / 180), room = (innerWidth - covered) / innerHeight;   // in a narrow window it is the width that counts
    this.whole = radius / Math.sin(Math.atan(lens * Math.min(1, room))) * 1.1;
    this.goal.side = (covered / innerHeight) * lens;   // in the middle of what is left
    this.farthest = this.whole * 1.7;
    this.goal.distance = this.whole;
    this.goal.at.set(0, 0, 0);
    this.before = null;
  }

  turn(yaw, pitch) {
    this.goal.yaw += yaw;
    this.goal.pitch = clamp(this.goal.pitch + pitch, -86, 86);
  }

  /** Goes to a place and closer to it, or back to where it was before with null. */
  look(place) {
    if (place) {
      this.before ??= this.goal.distance;
      this.goal.at.set(place.x, place.y, place.z);
      this.goal.distance = Math.min(this.goal.distance, 9.5);
    } else if (this.before) {
      this.goal.at.set(0, 0, 0);
      this.goal.distance = this.before;
      this.before = null;
    }
  }

  shake(amount) { this.shaking = amount; }

  zoom(clicks) { this.goal.distance = clamp(this.goal.distance * this.zoomStep ** clicks, this.nearest, this.farthest); }

  /** The line from the eye through a spot on the screen. */
  ray(x, y) {
    const caster = new THREE.Raycaster();
    this.lens.updateWorldMatrix(true, false);
    caster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.lens);
    return caster.ray;
  }

  lateUpdate(dt) {
    const { goal, now } = this, k = 1 - Math.exp(-this.smooth * dt);
    for (const key of ['yaw', 'pitch', 'distance', 'side']) now[key] += (goal[key] - now[key]) * k;
    now.at.lerp(goal.at, k * 0.7);
    this.object.rotation.set(-now.pitch, now.yaw, 0);
    this.object.position.copy(this.object.forward.multiplyScalar(-now.distance).add(now.at)).addScaledVector(this.object.right, -now.side * now.distance);
    if (this.shaking > 0.002) {
      this.shaking *= Math.exp(-4 * dt);
      for (const axis of ['x', 'y', 'z']) this.object.position[axis] += (Math.random() - 0.5) * this.shaking;
    }
  }
}
