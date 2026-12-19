import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import billingRoutes from './routes/billing.js';
import formsRoutes from './routes/forms.js';
import responsesRoutes from './routes/responses.js';
import publicRoutes from './routes/public.js';
import aiRoutes from './routes/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app = express();
// Behind a host's reverse proxy (Render, etc.) req.ip would otherwise be the
// proxy's address for every visitor, collapsing all rate limits into one bucket.
// Opt in with TRUST_PROXY (number of proxy hops, usually 1) so a direct-exposed
// server can't have its IP spoofed through X-Forwarded-For.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/forms', responsesRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) res.status(404).send('Not found');
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});
