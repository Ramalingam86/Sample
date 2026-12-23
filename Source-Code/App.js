import 'react-native-gesture-handler';
import './src/utils/webAlert';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';
import { ToolsProvider } from './src/context/ToolsContext';
import { BookingsProvider } from './src/context/BookingsContext';
import { ReviewsProvider } from './src/context/ReviewsContext';
import RootNavigator from './src/navigation/RootNavigator';
import ToastHost from './src/components/ToastHost';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ToolsProvider>
            <BookingsProvider>
              <ReviewsProvider>
                <StatusBar style="dark" />
                <RootNavigator />
                <ToastHost />
              </ReviewsProvider>
            </BookingsProvider>
          </ToolsProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
