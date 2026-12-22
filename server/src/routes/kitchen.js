import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createInvite, getInvite, getMembers, joinKitchen, removeMember } from '../services/kitchen.js';

const router = express.Router();

const answer = (handler) => (req, res) => {
  try {
    handler(req, res);
  } catch (err) {
    if (!err.status) throw err;
    res.status(err.status).json({ error: err.message });
  }
};

/** For the person who opens an invite link, who may not have an account yet. */
router.get('/invites/:code', answer((req, res) => {
  res.json({ ownerName: getInvite(req.params.code).name });
}));

router.get('/', requireAuth, (req, res) => {
  res.json({
    members: getMembers(req.kitchen.id).map((m) => ({ ...m, isOwner: m.id === req.kitchen.id })),
  });
});

router.post('/invites', requireAuth, (req, res) => {
  res.status(201).json({ code: createInvite(req.kitchen.id) });
});

router.post('/join', requireAuth, answer((req, res) => {
  const { code } = req.body;
  if (typeof code !== 'string') return res.status(400).json({ error: 'code is required' });
  joinKitchen(req.user, code);
  res.status(204).end();
}));

/** The owner can remove anyone who joined; everyone else can only leave. */
router.delete('/members/:id', requireAuth, answer((req, res) => {
  const id = Number(req.params.id);
  if (id !== req.user.id && req.user.id !== req.kitchen.id) {
    return res.status(403).json({ error: 'Only the person who started this kitchen can remove others.' });
  }
  removeMember(req.kitchen.id, id);
  res.status(204).end();
}));

export default router;
