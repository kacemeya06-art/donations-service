const router = require('express').Router();
const { z } = require('zod');
const auth = require('../middlewares/auth');
const controller = require('../controllers/donations');

const donationSchema = z.object({
  campaignId: z.string().min(1),
  amount: z.number().positive().multipleOf(0.01),
  currency: z.string().length(3).default('TND'),
});
const recurringSchema = z.object({ frequency: z.enum(['weekly', 'monthly']) });

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: result.error.issues });
  req.body = result.data;
  next();
};

router.param('id', (req, res, next, id) => {
  if (!z.uuid().safeParse(id).success) return res.status(400).json({ error: 'Invalid id' });
  next();
});

router.post('/', auth, validate(donationSchema), controller.create);
router.get('/me', auth, controller.findMine);
router.post('/:id/recurring', auth, validate(recurringSchema), controller.makeRecurring);

module.exports = router;