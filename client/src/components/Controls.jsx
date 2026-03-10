export default function Controls({
  step,
  onExpand,
  onRegenerate,
  onAnimate,
  onDownload,
  videoUrl,
}) {
  const isExpanding = step === 'expanding';
  const isAnimating = step === 'animating';
  const hasExpanded = ['expanded', 'animating', 'done'].includes(step);
  const isDone = step === 'done';

  return (
    <div>
      <div className="controls">
        {/* Expand — primary action before outpaint */}
        {!hasExpanded && (
          <button
            className={`btn btn-primary${isExpanding ? ' loading' : ''}`}
            onClick={onExpand}
            disabled={step !== 'loaded' || isExpanding}
          >
            <span>{isExpanding ? 'Expanding…' : 'Expand to 9:16'}</span>
          </button>
        )}

        {/* Regenerate — available after first outpaint */}
        {hasExpanded && (
          <button
            className={`btn${isExpanding ? ' loading' : ''}`}
            onClick={onRegenerate}
            disabled={isExpanding || isAnimating}
          >
            <span>{isExpanding ? 'Regenerating…' : 'Regenerate'}</span>
          </button>
        )}

        {/* Animate */}
        {hasExpanded && (
          <button
            className={`btn btn-primary${isAnimating ? ' loading' : ''}`}
            onClick={onAnimate}
            disabled={isExpanding || isAnimating}
          >
            <span>{isAnimating ? 'Animating…' : 'Animate'}</span>
          </button>
        )}

        {/* Download */}
        {isDone && videoUrl && (
          <button className="btn" onClick={onDownload}>
            Download MP4
          </button>
        )}
      </div>
    </div>
  );
}
