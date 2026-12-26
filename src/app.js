const express = require('express');

const app = express();
app.use(express.json());
app.use('/docs', require('swagger-ui-express').serve, require('swagger-ui-express').setup(require('./openapi.json')));
app.use('/donations', require('./routes/donations'));
app.use(require('./middlewares/errors'));
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'donations-service' });
});

if (require.main === module) {
  const { connect } = require('./config/rabbitmq');
  connect()
    .then(require('./events/consumer'))
    .then(() => app.listen(3003, () => console.log('Donations service on port 3003')))
    .catch(console.error);
}
module.exports = app;