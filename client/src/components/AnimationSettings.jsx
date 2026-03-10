function Slider({ label, value, min, max, step, onChange, disabled, display }) {
  const shown = display ? display(value) : (step < 1 ? value.toFixed(2) : Math.round(value));
  return (
    <div className="anim-slider">
      <div className="anim-slider-header">
        <span className="anim-label">{label}</span>
        <span className="anim-value">{shown}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={disabled}
        className="creativity-slider"
      />
    </div>
  );
}

export default function AnimationSettings({ settings, onChange, disabled }) {
  const set = (key, val) => onChange({ ...settings, [key]: val });

  return (
    <div className="anim-settings">
      <span className="preview-label" style={{ marginBottom: 12, display: 'block' }}>
        Animation Settings
      </span>
      <div className="anim-grid">
        <Slider
          label="Duration"
          value={settings.duration}
          min={3} max={8} step={0.5}
          display={(v) => `${v}s`}
          onChange={(v) => set('duration', v)}
          disabled={disabled}
        />
        <Slider
          label="Zoom"
          value={settings.zoom}
          min={0} max={0.08} step={0.005}
          display={(v) => v === 0 ? 'off' : v.toFixed(3)}
          onChange={(v) => set('zoom', v)}
          disabled={disabled}
        />
        <Slider
          label="Grain"
          value={settings.grain}
          min={0} max={30} step={1}
          display={(v) => v === 0 ? 'off' : Math.round(v)}
          onChange={(v) => set('grain', v)}
          disabled={disabled}
        />
        <Slider
          label="Saturation"
          value={settings.saturation}
          min={0.5} max={2} step={0.05}
          onChange={(v) => set('saturation', v)}
          disabled={disabled}
        />
        <Slider
          label="Flash"
          value={settings.flash}
          min={0} max={0.6} step={0.02}
          display={(v) => v === 0 ? 'off' : v.toFixed(2)}
          onChange={(v) => set('flash', v)}
          disabled={disabled}
        />
        <Slider
          label="Vignette"
          value={settings.vignette}
          min={0} max={1} step={0.1}
          display={(v) => v === 0 ? 'off' : v.toFixed(1)}
          onChange={(v) => set('vignette', v)}
          disabled={disabled}
        />
        <Slider
          label="Interference"
          value={settings.interference}
          min={0} max={1} step={0.1}
          display={(v) => v === 0 ? 'off' : v.toFixed(1)}
          onChange={(v) => set('interference', v)}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
