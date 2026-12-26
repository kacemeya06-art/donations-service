jest.mock('amqplib');
jest.mock('../src/config/db', () => jest.fn());

const amqp = require('amqplib');
const db = require('../src/config/db');
const rabbit = require('../src/config/rabbitmq');
const publisher = require('../src/events/publisher');
const consume = require('../src/events/consumer');

const channel = {
  assertExchange: jest.fn(),
  assertQueue: jest.fn().mockResolvedValue({ queue: 'q' }),
  bindQueue: jest.fn(),
  consume: jest.fn(),
  publish: jest.fn(),
  ack: jest.fn(),
  nack: jest.fn(),
};

test('publishes donation.created', async () => {
  publisher.donationCreated({}); // not connected yet: nothing happens
  amqp.connect.mockResolvedValue({ createChannel: async () => channel });
  await rabbit.connect();
  publisher.donationCreated({ id: '1', amount: '50.00' });
  expect(channel.publish).toHaveBeenCalledTimes(1);
});

test('confirms a paid donation', async () => {
  const update = jest.fn();
  db.mockReturnValue({ where: () => ({ update }) });
  await consume(channel);
  const handle = channel.consume.mock.calls[0][1];

  await handle({ content: Buffer.from('{"donationId":"1"}') });
  expect(update).toHaveBeenCalledWith({ status: 'confirmed' });
  expect(channel.ack).toHaveBeenCalled();

  jest.spyOn(console, 'error').mockImplementation(() => {});
  await handle({ content: Buffer.from('not json') });
  expect(channel.nack).toHaveBeenCalled();
});