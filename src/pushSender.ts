import { Expo, ExpoPushMessage } from 'expo-server-sdk';

const expo = new Expo();

export interface PushSendResult {
  to: string;
  success: boolean;
  error?: string;
}

export async function sendPushNotifications(
  messages: ExpoPushMessage[]
): Promise<PushSendResult[]> {
  const validMessages = messages.filter((message): message is ExpoPushMessage => {
    if (typeof message.to !== 'string' || !Expo.isExpoPushToken(message.to)) {
      console.warn(`Skipping invalid Expo push token: ${String(message.to)}`);
      return false;
    }
    return true;
  });

  if (validMessages.length === 0) return [];

  const chunks = expo.chunkPushNotifications(validMessages);
  const results: PushSendResult[] = [];

  for (const chunk of chunks) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      tickets.forEach((ticket, index) => {
        const to = chunk[index].to as string;
        if (ticket.status === 'error') {
          console.error(`Push notification error for ${to}: ${ticket.message}`);
          results.push({ to, success: false, error: ticket.message });
        } else {
          results.push({ to, success: true });
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to send push notification chunk:', message);
      chunk.forEach((chunkMessage) => {
        results.push({
          to: chunkMessage.to as string,
          success: false,
          error: message,
        });
      });
    }
  }

  return results;
}
