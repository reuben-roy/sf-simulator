export const lookDelay = 1.45

export class WalkingCamera {
  private basis?: { yaw: number, forward: number, right: number, stick: boolean }
  private returnAt = 0
  private level = 0.275
  following = false

  reset(level = this.level) {
    this.level = level
    this.basis = undefined
    this.returnAt = 0
    this.following = false
  }

  movementYaw(yaw: number, forward: number, right: number, stick: boolean) {
    if (Math.hypot(forward, right) <= 0.07) {
      this.basis = undefined
      return yaw
    }
    // A new key combination takes its bearings from the current view.
    // Small changes during a continuous stick gesture are still one input.
    const held = this.basis
    if (!held || held.stick !== stick || (!stick && (forward !== held.forward || right !== held.right))) {
      this.basis = { yaw, forward, right, stick }
      return yaw
    }
    return held.yaw
  }

  turn(delta: number, time: number) {
    if (this.basis) this.basis.yaw += delta
    this.following = true
    this.returnAt = time + lookDelay
  }

  follow(yaw: number, tilt: number, facing: number, time: number, dt: number) {
    if (!this.following || time <= this.returnAt) return { yaw, tilt }
    const delta = facing - yaw
    const ease = 1 - Math.exp(-dt * 4.8)
    return {
      yaw: yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease,
      tilt: tilt + (this.level - tilt) * ease,
    }
  }
}
