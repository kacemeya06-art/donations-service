const db = require('../config/db');

async function init() {
  if (!(await db.schema.hasTable('donations'))) {
    await db.schema.createTable('donations', (t) => {
      t.uuid('id').primary().defaultTo(db.fn.uuid());
      t.string('donorId').notNullable();
      t.string('campaignId').notNullable();
      t.decimal('amount', 12, 2).notNullable();
      t.string('currency').notNullable().defaultTo('TND');
      t.string('status').notNullable().defaultTo('pending');
      t.boolean('isRecurring').notNullable().defaultTo(false);
      t.timestamp('createdAt').notNullable().defaultTo(db.fn.now());
    });
  }

  if (!(await db.schema.hasTable('recurring_plans'))) {
    await db.schema.createTable('recurring_plans', (t) => {
      t.uuid('id').primary().defaultTo(db.fn.uuid());
      t.uuid('donationId').notNullable().references('donations.id');
      t.string('frequency').notNullable();
      t.date('nextChargeDate').notNullable();
      t.boolean('active').notNullable().defaultTo(true);
      t.timestamp('createdAt').notNullable().defaultTo(db.fn.now());
    });
  }

  console.log('Tables ready');
}

init().catch(console.error).finally(() => db.destroy());