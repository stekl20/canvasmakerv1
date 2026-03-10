import express from 'express';
import { exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { promisify } from 'util';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const execAsync = promisify(exec);
const router = express.Router();

function buildFilter(s, horizontal) {
  const { zoom, grain, saturation, flash, vignette, interference, duration } = s;
  const filters = [];

  // 1. Breathe zoom — sine period = duration for seamless loop
  if (horizontal) {
    // zoompan distorts landscape inputs; use fps+scale+crop instead
    const scaleExpr = zoom > 0
      ? `1+${zoom}*sin(3.14159*t/${duration})`
      : '1';
    filters.push(
      `fps=30`,
      `scale=w='2*trunc(iw*(${scaleExpr})/2)':h='2*trunc(ih*(${scaleExpr})/2)':eval=frame`,
      `crop=1920:1080`
    );
  } else {
    const zExpr = zoom > 0
      ? `1+${zoom}*sin(PI*on/(30*${duration}))`
      : '1';
    filters.push(
      `zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:fps=30:s=1080x1920`
    );
  }

  // 2. Grain — temporal noise for cinematic texture
  if (grain > 0) {
    filters.push(`noise=alls=${Math.round(grain)}:allf=t`);
  }

  // 3. Hue — combines saturation, flash, and interference into one filter
  const needsHue = Math.abs(saturation - 1.0) > 0.01 || flash > 0 || interference > 0;
  if (needsHue) {
    const parts = [`s=${saturation.toFixed(2)}`];

    // Hue oscillation (interference color shift, ±20° at max)
    if (interference > 0) {
      parts.push(`h='${(interference * 20).toFixed(2)}*sin(6.28318*t*8)'`);
    }

    // Brightness expression (flash + interference micro-flicker)
    const bTerms = [];
    if (flash > 0) {
      // Sharp brightness spikes (^4 makes them look like quick flashes)
      bTerms.push(`${flash.toFixed(3)}*pow(max(0,sin(6.28318*t*1.5)),4)`);
    }
    if (interference > 0) {
      // High-frequency micro-flicker
      bTerms.push(`${(interference * 0.04).toFixed(4)}*abs(sin(6.28318*t*22))`);
    }
    if (bTerms.length > 0) {
      parts.push(`b='${bTerms.join('+')}'`);
    }

    filters.push(`hue=${parts.join(':')}`);
  }

  // 4. Vignette — darkens edges, intensity 0→1 maps to angle 0→PI/2
  if (vignette > 0) {
    filters.push(`vignette=${(vignette * Math.PI / 2).toFixed(4)}`);
  }

  // 5. Format — required for broad player compatibility
  filters.push('format=yuv420p');

  return filters.join(',');
}

router.post('/', express.json(), async (req, res) => {
  const { imagePath, settings = {}, orientation } = req.body;
  const horizontal = orientation === 'horizontal';

  if (!imagePath) {
    return res.status(400).json({ error: 'imagePath required' });
  }

  const s = {
    duration:     Math.min(8, Math.max(3, parseFloat(settings.duration)     || 4.5)),
    zoom:         Math.min(0.1, Math.max(0, parseFloat(settings.zoom)        || 0.025)),
    grain:        Math.min(30, Math.max(0, parseFloat(settings.grain)        || 5)),
    saturation:   Math.min(2, Math.max(0.5, parseFloat(settings.saturation) || 1.0)),
    flash:        Math.min(0.6, Math.max(0, parseFloat(settings.flash)       || 0)),
    vignette:     Math.min(1, Math.max(0, parseFloat(settings.vignette)      || 0)),
    interference: Math.min(1, Math.max(0, parseFloat(settings.interference)  || 0)),
  };

  const id = randomUUID();
  const outputPath = path.join(__dirname, '../output', `canvas_${id}.mp4`);
  const vf = buildFilter(s, horizontal);

  const cmd = [
    'ffmpeg -y',
    `-loop 1 -i "${imagePath}"`,
    `-vf "${vf}"`,
    `-t ${s.duration}`,
    '-c:v libx264 -preset medium -crf 18',
    '-movflags +faststart',
    `"${outputPath}"`,
  ].join(' ');

  try {
    await execAsync(cmd, { timeout: 120000 });
    res.json({ videoUrl: `/output/canvas_${id}.mp4`, videoPath: outputPath });
  } catch (err) {
    console.error('FFmpeg error:', err.stderr || err.message);
    res.status(500).json({ error: 'FFmpeg failed', detail: err.stderr || err.message });
  }
});

export default router;
