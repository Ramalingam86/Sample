// React Native Web ships Alert.alert as a no-op. Provide native browser dialogs
// on web so confirmation actions (approve, reject, delete, return, logout) work
// in browser previews as they do on iOS/Android.
import { Alert, Platform } from 'react-native';

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = function webAlert(title, message, buttons) {
    const actions = Array.isArray(buttons) && buttons.length ? buttons : [{ text: 'OK' }];
    const cancel = actions.find((b) => b.style === 'cancel');
    const primary = actions.find((b) => b.style !== 'cancel');
    const body = [title, message].filter(Boolean).join('\n\n');

    if (cancel && primary) {
      if (window.confirm(body)) primary.onPress?.();
      else cancel.onPress?.();
      return;
    }
    window.alert(body);
    actions[0]?.onPress?.();
  };
}

export default Alert;
