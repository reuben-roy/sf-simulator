import { useState } from 'preact/hooks'
import { chooseMode, parseMode, scales, upscale, showStats, toggleStats } from './upscale'

export function RenderSetting() {
  const [mode, setMode] = useState(upscale)
  const [stats, setStats] = useState(showStats)
  const screen = document.querySelector<HTMLCanvasElement>('.bw-world, .street>canvas')
  const input = screen?.dataset.internal
  const supported = screen?.dataset.temporal !== 'unavailable'
  const active = !supported && scales[mode] > 1 ? 'auto' : mode
  return (
    <div class="sf-render">
      <label>
        3D resolution
        <select
          value={active}
          onChange={(e) => {
            const choice = parseMode(e.currentTarget.value)
            chooseMode(choice)
            setMode(choice)
          }}
        >
          <option value="auto">Auto</option>
          <option value="native">Native</option>
          <option disabled={!supported} value="quality">
            Temporal · Quality
          </option>
          <option disabled={!supported} value="balanced">
            Temporal · Balanced
          </option>
          <option disabled={!supported} value="performance">
            Temporal · Performance
          </option>
        </select>
      </label>
      <small>
        {!supported
          ? 'Temporal upscaling unavailable on this device.'
          : screen && input && screen.dataset.upscale === mode
            ? 'Street view · ' + input + ' → ' + screen.width + '×' + screen.height
            : 'Applies to streets and Breakaway when you resume.'}
      </small>
      <label class="sf-stats">
        <input
          type="checkbox"
          checked={stats}
          onChange={(e) => {
            toggleStats(e.currentTarget.checked)
            setStats(e.currentTarget.checked)
          }}
        />
        Show FPS and resolution
      </label>
    </div>
  )
}
