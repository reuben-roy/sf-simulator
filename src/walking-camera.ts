import { damp, dampAngle } from 'maath/easing'

export const lookDelay = 1.45

// Movement is always relative to the current view. Automatic yaw only runs
// when it cannot feed back into a directional input.
export class WalkingCamera {
  private returnAt = 0
  private level = 0.275
  private duration = 0
  private direction = 0
  private motion?: { yaw: number; tilt: number }
  following = false

  reset(level = this.level) {
    this.level = level
    this.motion = undefined
    this.returnAt = 0
    this.duration = 0
    this.following = false
  }

  look(time: number) {
    this.motion = undefined
    this.following = true
    this.returnAt = time + lookDelay
  }

  drive(forward: number, right: number, walking: boolean, time: number, dt: number) {
    if (Math.hypot(forward, right) <= 0.07) {
      this.duration = 0
      if (walking) this.following = true // A ground tap supplies a world-space destination.
      return
    }
    this.motion = undefined
    const direction = Math.atan2(right, forward)
    if (Math.cos(direction - this.direction) < 0.85) this.duration = 0
    this.direction = direction
    this.duration = walking ? this.duration + dt : 0
    this.returnAt = Math.max(this.returnAt, time + 0.4)
    // Backing away and tapping a side key are positioning moves.
    this.following = forward >= -0.07 && this.duration >= 0.32
  }

  follow(yaw: number, tilt: number, facing: number, time: number, dt: number) {
    if (!this.following || time <= this.returnAt || dt <= 0) return
    const view = this.motion ??= { yaw, tilt }
    dampAngle(view, 'yaw', facing, 0.52, dt, 1.55)
    damp(view, 'tilt', this.level, 0.6, dt, 0.65)
    return view
  }
}
