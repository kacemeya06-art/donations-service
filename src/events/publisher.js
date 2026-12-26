const { EXCHANGE, getChannel } = require('../config/rabbitmq');

exports.donationCreated = (d) => {
  const channel = getChannel();
  if (!channel) return;
  const message = {
    donationId: d.id, campaignId: d.campaignId, donorId: d.donorId,
    amount: Number(d.amount), currency: d.currency, createdAt: d.createdAt,
  };
  channel.publish(EXCHANGE, 'donation.created', Buffer.from(JSON.stringify(message)), { persistent: true });
};