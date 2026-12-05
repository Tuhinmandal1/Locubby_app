// Local notifications: Android shows them even when the app is closed. No internet needed.
import * as Notifications from 'expo-notifications';
import type { Planned } from './logic';

const CHANNEL = 'deadlines';
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function ensureChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Deadline reminders', importance: Notifications.AndroidImportance.HIGH });
}

export async function askPermission(): Promise<boolean> {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
export const hasPermission = async () => (await Notifications.getPermissionsAsync()).granted;

let queue: Promise<unknown> = Promise.resolve();
/** Replaces everything scheduled with the current plan. Runs one at a time, so nothing is scheduled twice. */
export function schedule(list: Planned[]) {
  queue = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(await hasPermission())) return;
    await ensureChannel();
    for (const n of list) {
      await Notifications.scheduleNotificationAsync({
        identifier: n.key,
        content: { title: n.title, body: n.body, data: { itemId: n.itemId } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
      });
    }
  }).catch((e) => console.warn('Could not schedule reminders', e));
  return queue;
}
export async function sendTest() {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Locubby', body: 'Reminders are working on this phone.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}
export function useTappedItem(): { id: string; stamp: number } | null {
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.content.data?.itemId;
  return response && typeof id === 'string' ? { id, stamp: response.notification.date } : null;
}
