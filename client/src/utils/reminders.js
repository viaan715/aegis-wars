// Notifications on this device, on shopping day (server/src/services/shoppingReminders.js, public/sw.js).
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';

/** The browser's push service, or undefined where there is none. */
async function getPush() {
  if (IN_CLAUDE || !('PushManager' in window)) return undefined;
  return (await navigator.serviceWorker?.getRegistration())?.pushManager;
}

/** True, false, or undefined where reminders can't work. */
export async function isReminding(remindAt) {
  const push = await getPush();
  if (!push) return undefined;
  const device = await push.getSubscription();
  // Browsers sometimes change the address, so keep the server up to date.
  if (device) api.remindDevice(device.endpoint, remindAt).catch(console.error);
  return Boolean(device);
}

export async function startReminding(remindAt) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked. Allow them for NutriMetric in your browser’s site settings, then try again.');
  }
  const { key } = await api.getReminderKey();
  const push = await getPush();
  let device;
  try {
    device = await push.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  } catch (err) {
    console.error('Reminders:', err);
    throw new Error("This browser couldn't switch reminders on. Check your connection and try again.");
  }
  await api.remindDevice(device.endpoint, remindAt);
}

export async function stopReminding() {
  await (await (await getPush())?.getSubscription())?.unsubscribe();
}
