export default function Preview({ originalUrl, originalInfo, outpaintedUrl, videoUrl }) {
  return (
    <div className="previews">
      {/* Original */}
      <div className="preview-block">
        <span className="preview-label">Original</span>
        <div className="preview-original">
          {originalUrl ? (
            <img src={originalUrl} alt="Original artwork" />
          ) : (
            <div className="preview-placeholder">—</div>
          )}
        </div>
        {originalInfo && (
          <span className="file-info">
            {originalInfo.name} · {originalInfo.width}×{originalInfo.height}
          </span>
        )}
      </div>

      {/* 9:16 result */}
      <div className="preview-block">
        <span className="preview-label">9:16 Canvas</span>
        <div className="preview-916">
          {videoUrl ? (
            <video
              src={videoUrl}
              autoPlay
              loop
              muted
              playsInline
            />
          ) : outpaintedUrl ? (
            <img src={outpaintedUrl} alt="Outpainted canvas" />
          ) : (
            <div className="preview-placeholder">Expand →</div>
          )}
        </div>
        {videoUrl && (
          <span className="file-info">1080 × 1920 · 4.5s loop</span>
        )}
      </div>
    </div>
  );
}
