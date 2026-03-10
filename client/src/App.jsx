import { useState, useCallback, useEffect, useRef } from 'react';
import AnimationSettings from './components/AnimationSettings.jsx';

const DEFAULT_SETTINGS = {
  duration:     4.5,
  zoom:         0.025,
  grain:        5,
  saturation:   1.0,
  flash:        0,
  vignette:     0,
  interference: 0,
};

// step machine: empty → loaded → animating → done
export default function App() {
  const [step, setStep] = useState('empty');
  const [imageUrl, setImageUrl] = useState(null);   // preview (object URL)
  const [imagePath, setImagePath] = useState(null); // server path for FFmpeg
  const [imageInfo, setImageInfo] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [orientation, setOrientation] = useState('vertical'); // 'vertical' | 'horizontal'

  const handleFile = useCallback(async (f) => {
    if (!f) return;
    setError(null);
    setVideoUrl(null);
    setImageUrl(URL.createObjectURL(f));
    setStep('uploading');

    // Read dimensions for display
    const img = new Image();
    img.onload = () => setImageInfo({ name: f.name, width: img.naturalWidth, height: img.naturalHeight });
    img.src = URL.createObjectURL(f);

    // Upload to server — normalizes to target resolution PNG
    try {
      const formData = new FormData();
      formData.append('image', f);
      formData.append('orientation', orientation);
      const res = await fetch('/api/save', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setImagePath(data.imagePath);
      setStep('loaded');
    } catch (err) {
      setError(err.message);
      setStep('empty');
    }
  }, [orientation]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleAnimate = useCallback(async () => {
    if (!imagePath) return;
    setStep('animating');
    setError(null);
    setVideoUrl(null);

    try {
      const res = await fetch('/api/animate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagePath, settings, orientation }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Animate failed');
      setVideoUrl(data.videoUrl);
      setStep('done');
    } catch (err) {
      setError(err.message);
      setStep('loaded');
    }
  }, [imagePath, settings]);

  const handleDownload = useCallback(() => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `canvas_${Date.now()}.mp4`;
    a.click();
  }, [videoUrl]);

  const busy = step === 'uploading' || step === 'animating';
  const isHorizontal = orientation === 'horizontal';

  const handleOrientationChange = useCallback((o) => {
    if (o === orientation) return;
    setOrientation(o);
    setStep('empty');
    setImageUrl(null);
    setImagePath(null);
    setImageInfo(null);
    setVideoUrl(null);
    setError(null);
  }, [orientation]);

  // Gapless loop: rAF checks every ~16ms so we catch the end point
  // before the browser freezes, unlike timeupdate which fires every ~250ms
  const videoRef = useRef(null);
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !videoUrl) return;
    let rafId;
    const tick = () => {
      if (vid.duration && vid.currentTime >= vid.duration - 0.05) {
        vid.currentTime = 0;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [videoUrl]);

  // ── Empty state ────────────────────────────────────────────────────────────
  if (step === 'empty' || step === 'uploading') {
    return (
      <>
        <header className="header">
          <span className="header-title">Canvas Maker</span>
        </header>
        <main className="main">
          <div className="orientation-toggle">
            <button
              className={`btn${!isHorizontal ? ' btn-primary' : ''}`}
              onClick={() => handleOrientationChange('vertical')}
            >9:16 Vertical</button>
            <button
              className={`btn${isHorizontal ? ' btn-primary' : ''}`}
              onClick={() => handleOrientationChange('horizontal')}
            >16:9 Horizontal</button>
          </div>
          <div className="dropzone-wrapper">
            <div
              className={`dropzone${step === 'uploading' ? ' loading-zone' : ''}`}
              onClick={() => !busy && document.getElementById('file-input').click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <svg className="dropzone-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
              </svg>
              <span className="dropzone-label">
                {step === 'uploading' ? 'Uploading…' : `Drop ${isHorizontal ? '16:9' : '9:16'} image here`}
              </span>
              <span className="dropzone-sub">
                JPG, PNG, WEBP · Will be normalized to {isHorizontal ? '1920×1080' : '1080×1920'}
              </span>
              <input
                id="file-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
            </div>
          </div>
          {error && <div className="error-bar" style={{ maxWidth: 380, margin: '16px auto 0' }}>{error}</div>}
        </main>
      </>
    );
  }

  // ── Loaded / animating / done ──────────────────────────────────────────────
  return (
    <>
      <header className="header">
        <span className="header-title">Canvas Maker</span>
      </header>

      <main className="main main--loaded">
        {/* Preview */}
        <div className="preview-column">
          <span className="preview-label">
            {isHorizontal
              ? (videoUrl ? '16:9 Canvas (animated)' : '16:9 Canvas')
              : (videoUrl ? '9:16 Canvas (animated)' : '9:16 Canvas')}
          </span>
          <div className={isHorizontal ? 'preview-169' : 'preview-916'}>
            {videoUrl ? (
              <video ref={videoRef} src={videoUrl} autoPlay muted playsInline />
            ) : imageUrl ? (
              <img src={imageUrl} alt="Canvas preview" />
            ) : null}
          </div>
          {imageInfo && (
            <span className="file-info">{imageInfo.name} · {imageInfo.width}×{imageInfo.height}</span>
          )}
        </div>

        {/* Controls column */}
        <div className="controls-column">
          <AnimationSettings
            settings={settings}
            onChange={setSettings}
            disabled={busy}
          />

          <div className="controls" style={{ marginTop: 24 }}>
            <button
              className={`btn btn-primary${step === 'animating' ? ' loading' : ''}`}
              onClick={handleAnimate}
              disabled={busy}
            >
              <span>{step === 'animating' ? 'Animating…' : 'Animate'}</span>
            </button>

            {videoUrl && (
              <button className="btn" onClick={handleDownload}>
                Download MP4
              </button>
            )}
          </div>

          {error && <div className="error-bar">{error}</div>}

          <div style={{ marginTop: 16 }}>
            <label>
              <span className="btn" style={{ display: 'inline-block', cursor: 'pointer' }}>
                {step === 'animating' ? '…' : 'Swap Image'}
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                style={{ display: 'none' }}
                disabled={busy}
                onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
              />
            </label>
          </div>
        </div>
      </main>
    </>
  );
}
