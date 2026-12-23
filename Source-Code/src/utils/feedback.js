// Centralised acknowledgement system.
// Every performed action receives feedback matched to its mode:
//   - blocking alerts for key actions (auth, listing, booking, payment, return, rating)
//   - brief non-blocking toasts for light actions (filters, photos, dates, toggles)
// Alert.alert is patched by src/utils/webAlert.js on web so native and browser both display popups.
import { Alert } from 'react-native';

export const FEEDBACK_MODES = {
  success: { icon: '✅', label: 'Success', toastTone: 'success' },
  error: { icon: '⚠️', label: 'Error', toastTone: 'error' },
  warning: { icon: '🟠', label: 'Attention', toastTone: 'warning' },
  info: { icon: 'ℹ️', label: 'Info', toastTone: 'info' },
  confirm: { icon: '❓', label: 'Confirm', toastTone: 'info' },
  simulated: { icon: '💳', label: 'Simulated', toastTone: 'warning' },
  auth: { icon: '🔐', label: 'Account', toastTone: 'success' },
};

function labelledTitle(mode, title) {
  const icon = FEEDBACK_MODES[mode]?.icon || FEEDBACK_MODES.info.icon;
  return `${icon} ${title}`;
}

export function showFeedback(mode, title, message, onDone) {
  const buttons = typeof onDone === 'function'
    ? [{ text: 'OK', onPress: onDone }]
    : (Array.isArray(onDone) ? onDone : [{ text: 'OK' }]);
  Alert.alert(labelledTitle(mode, title), message, buttons);
  return { mode, title, message };
}

export function showSuccess(title, message, onDone) {
  return showFeedback('success', title, message, onDone);
}

export function showError(title, message) {
  return showFeedback('error', title, message);
}

export function showWarning(title, message, onDone) {
  return showFeedback('warning', title, message, onDone);
}

export function showInfo(title, message, onDone) {
  return showFeedback('info', title, message, onDone);
}

// Simulated payment acknowledgement is visually distinct from a real charge.
export function showSimulated(title, message, onDone) {
  return showFeedback('simulated', title, message, onDone);
}

export function showAuthSuccess(title, message, onDone) {
  return showFeedback('auth', title, message, onDone);
}

export function confirmAction({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
}) {
  Alert.alert(labelledTitle('confirm', title), message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

// --- Non-blocking toasts for light actions -----------------------------------
let toastListener = null;

export function subscribeToasts(listener) {
  toastListener = listener;
  return () => {
    if (toastListener === listener) toastListener = null;
  };
}

export function showToast(mode, title, message = '') {
  const meta = FEEDBACK_MODES[mode] || FEEDBACK_MODES.info;
  const toast = { mode, tone: meta.toastTone, icon: meta.icon, title, message };
  toastListener?.(toast);
  return toast;
}

export default {
  FEEDBACK_MODES,
  showFeedback,
  showSuccess,
  showError,
  showWarning,
  showInfo,
  showSimulated,
  showAuthSuccess,
  confirmAction,
  showToast,
  subscribeToasts,
};
