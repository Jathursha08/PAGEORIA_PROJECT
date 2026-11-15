import { Alert, Platform } from 'react-native';

// React Native Alert.alert is not implemented consistently on the web.
// Use the browser confirmation there and keep the native dialog on devices.
export function confirmDelete({ title, message, confirmLabel = 'Delete', onConfirm }) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) {
      return onConfirm?.();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
