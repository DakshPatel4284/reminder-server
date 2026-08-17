import { ExpoPushMessage } from 'expo-server-sdk';
import { db } from './firebase-admin';
import { sendPushNotifications } from './pushSender';
import { sendEmailReminder } from './emailSender';

const TASKS_COLLECTION = 'tasks';
const USERS_COLLECTION = 'users';
const NOTIFICATIONS_COLLECTION = 'notifications';

const WINDOW_MIN_MINUTES = 55;
const WINDOW_MAX_MINUTES = 65;

interface TaskDoc {
  title: string;
  description: string;
  dateTime: string;
  clientName: string;
  clientPhone: string;
  clientUserId?: string;
  clientEmail?: string;
  createdBy: string;
  createdAt: string;
  reminderSent: boolean;
}

interface UserDoc {
  phone: string;
  name: string;
  pushToken?: string;
  createdAt: string;
}

export async function checkAndSendReminders(): Promise<void> {
  const now = new Date();
  const windowStart = new Date(now.getTime() + WINDOW_MIN_MINUTES * 60 * 1000);
  const windowEnd = new Date(now.getTime() + WINDOW_MAX_MINUTES * 60 * 1000);

  const snapshot = await db
    .collection(TASKS_COLLECTION)
    .where('reminderSent', '==', false)
    .where('dateTime', '>=', windowStart.toISOString())
    .where('dateTime', '<=', windowEnd.toISOString())
    .get();

  if (snapshot.empty) {
    console.log('No tasks due for a reminder right now.');
    return;
  }

  console.log(`Found ${snapshot.size} task(s) due for a reminder.`);

  for (const taskDoc of snapshot.docs) {
    await processTask(taskDoc.id, taskDoc.data() as TaskDoc);
  }
}

async function getUser(userId: string): Promise<UserDoc | null> {
  const snap = await db.collection(USERS_COLLECTION).doc(userId).get();
  return snap.exists ? (snap.data() as UserDoc) : null;
}

async function processTask(taskId: string, task: TaskDoc): Promise<void> {
  try {
    const creator = await getUser(task.createdBy);
    const client = task.clientUserId ? await getUser(task.clientUserId) : null;

    const messages: ExpoPushMessage[] = [];

    if (creator?.pushToken) {
      messages.push({
        to: creator.pushToken,
        sound: 'default',
        title: 'Upcoming Task',
        body: `${task.title} in 1 hour`,
        data: { taskId, role: 'creator' },
      });
    }

    if (client?.pushToken) {
      messages.push({
        to: client.pushToken,
        sound: 'default',
        title: 'Upcoming Task',
        body: `${task.title} with ${creator?.name ?? task.clientName} in 1 hour`,
        data: { taskId, role: 'client' },
      });
    } else if (task.clientEmail) {
      const delivered = await sendEmailReminder(
        task.clientEmail,
        'Upcoming Task Reminder',
        `${task.title} with ${creator?.name ?? 'your contact'} in 1 hour`
      );
      await logNotification(taskId, 'email', task.clientEmail, delivered);
    }

    if (messages.length > 0) {
      const results = await sendPushNotifications(messages);
      for (const result of results) {
        await logNotification(taskId, 'push', result.to, result.success, result.error);
      }
    }

    await db.collection(TASKS_COLLECTION).doc(taskId).update({ reminderSent: true });
  } catch (error) {
    console.error(`Failed to process reminder for task ${taskId}:`, error);
  }
}

async function logNotification(
  taskId: string,
  channel: 'push' | 'email',
  recipient: string,
  success: boolean,
  error?: string
): Promise<void> {
  await db.collection(NOTIFICATIONS_COLLECTION).add({
    taskId,
    channel,
    recipient,
    success,
    error: error ?? null,
    sentAt: new Date().toISOString(),
  });
}
