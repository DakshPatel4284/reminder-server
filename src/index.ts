import 'dotenv/config';
import express from 'express';
import cron from 'node-cron';
import { checkAndSendReminders } from './reminderChecker';

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.get('/', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'reminder-server' });
});

cron.schedule('*/5 * * * *', () => {
  console.log('Running scheduled reminder check...');
  checkAndSendReminders().catch((error) => {
    console.error('Reminder check failed:', error);
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`reminder-server listening on port ${PORT}`);
});
