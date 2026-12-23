import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { daysLeft, startOfDay, toDate } from './dateUtils';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions() {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('toolshare-reminders', {
        name: 'Return reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1B7F4B',
      });
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('[ToolShare] Notification permission unavailable:', error);
    return false;
  }
}

export async function cancelBookingReminders(bookingId) {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const matches = scheduled.filter((n) => n?.content?.data?.bookingId === bookingId);
    await Promise.all(matches.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  } catch (error) {
    console.warn('[ToolShare] Could not cancel reminders:', error);
  }
}

export async function scheduleReturnReminders(booking) {
  if (Platform.OS === 'web') return false;
  const granted = await requestNotificationPermissions();
  if (!granted) return false;

  await cancelBookingReminders(booking.id);
  if (!['active', 'returnSubmitted', 'approved'].includes(booking.status)) return false;

  const due = startOfDay(toDate(booking.dueDate || booking.endDate));
  const left = daysLeft(due);
  const reminders = [];

  if (left >= 1) {
    const tomorrow = new Date(due);
    tomorrow.setDate(tomorrow.getDate() - 1);
    tomorrow.setHours(9, 0, 0, 0);
    if (tomorrow.getTime() > Date.now()) reminders.push({ trigger: tomorrow, body: `Reminder: ${booking.toolName} is due back tomorrow.` });
  }
  if (left >= 0) {
    const dueMorning = new Date(due);
    dueMorning.setHours(9, 0, 0, 0);
    const trigger = left === 0 && dueMorning.getTime() <= Date.now() ? new Date(Date.now() + 60 * 1000) : dueMorning;
    reminders.push({ trigger, body: `${booking.toolName} is due back today. Please arrange the return.` });
  }

  try {
    for (const reminder of reminders) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'ToolShare Return Reminder',
          body: reminder.body,
          data: { bookingId: booking.id, screen: 'ReturnManagement' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.trigger,
          channelId: 'toolshare-reminders',
        },
      });
    }
    return true;
  } catch (error) {
    console.warn('[ToolShare] Could not schedule reminders:', error);
    return false;
  }
}
