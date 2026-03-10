import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import animateRouter from './routes/animate.js';
import saveRouter from './routes/save.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve generated files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/output', express.static(path.join(__dirname, 'output')));

app.use('/api/animate', animateRouter);
app.use('/api/save', saveRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
