const publisher = require('../events/publisher');
const db = require('../config/db');

async function checkCampaign(id) {
  if (!process.env.CAMPAIGNS_URL) return; // campaigns service not connected yet
  const res = await fetch(`${process.env.CAMPAIGNS_URL}/campaigns/${encodeURIComponent(id)}/progress`);
  if (!res.ok) throw Object.assign(new Error('Campaign not found'), { status: 404 });
}

exports.create = async (donorId, data) => {
  await checkCampaign(data.campaignId);
  const [donation] = await db('donations').insert({ ...data, donorId }).returning('*');
    publisher.donationCreated(donation);
    return donation;
};

exports.findMine = (donorId) =>
  db('donations').where({ donorId }).orderBy('createdAt', 'desc');

exports.makeRecurring = (donorId, id, frequency) =>
  db.transaction(async (trx) => {
    const donation = await trx('donations').where({ id, donorId }).forUpdate().first();
    if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
    if (donation.isRecurring) throw Object.assign(new Error('Already recurring'), { status: 409 });

    await trx('donations').where({ id }).update({ isRecurring: true });
    const step = frequency === 'weekly' ? '1 week' : '1 month';
    const [plan] = await trx('recurring_plans')
      .insert({ donationId: id, frequency, nextChargeDate: trx.raw('CURRENT_DATE + ?::interval', [step]) })
      .returning('*');
    return plan;
  });