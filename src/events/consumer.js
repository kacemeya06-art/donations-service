const db = require('../config/db');
const { EXCHANGE } = require('../config/rabbitmq');

module.exports = async (channel) => {
  const { queue } = await channel.assertQueue('donations.payment-succeeded', { durable: true });
  await channel.bindQueue(queue, EXCHANGE, 'payment.succeeded');

  await channel.consume(queue, async (msg) => {
    if (!msg) return;
    try {
      const { donationId } = JSON.parse(msg.content.toString());
      await db('donations').where({ id: donationId }).update({ status: 'confirmed' });
      channel.ack(msg);
    } catch (err) {
      console.error(err);
      channel.nack(msg, false, false); // drop the bad message
    }
  });
};