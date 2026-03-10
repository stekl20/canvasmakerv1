import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => {
    cb(null, `expanded_${randomUUID()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  },
  limits: { fileSize: 100 * 1024 * 1024 },
});

// Save a pre-expanded image and normalize it to the target resolution.
// orientation=horizontal → 1920×1080 (16:9), default → 1080×1920 (9:16)
router.post('/', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image uploaded' });
  }

  const uploadedPath = req.file.path;
  const horizontal = req.body.orientation === 'horizontal';
  const [w, h] = horizontal ? [1920, 1080] : [1080, 1920];

  try {
    const id = randomUUID();
    const savedPath = path.join(__dirname, '../uploads', `outpainted_${id}.png`);

    await sharp(uploadedPath)
      .resize(w, h, { fit: 'cover', position: 'centre' })
      .png()
      .toFile(savedPath);

    fs.unlinkSync(uploadedPath);

    res.json({ imageUrl: `/uploads/outpainted_${id}.png`, imagePath: savedPath });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
