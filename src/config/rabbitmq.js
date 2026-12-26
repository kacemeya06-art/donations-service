const amqp = require('amqplib');

const EXCHANGE = 'donations.events';
let channel;

async function connect() {
  const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
  channel = await connection.createChannel();
  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  return channel;
}

module.exports = { EXCHANGE, connect, getChannel: () => channel };