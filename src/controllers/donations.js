const service = require('../services/donations');

exports.create = async (req, res) => {
  res.status(201).json(await service.create(req.user.id, req.body));
};

exports.findMine = async (req, res) => {
  res.json(await service.findMine(req.user.id));
};

exports.makeRecurring = async (req, res) => {
  const plan = await service.makeRecurring(req.user.id, req.params.id, req.body.frequency);
  res.status(201).json(plan);
};