import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useBookings } from '../context/BookingsContext';
import { isDueToday, isOverdue } from '../utils/dateUtils';

import HomeScreen from '../screens/home/HomeScreen';
import ExploreScreen from '../screens/tools/ExploreScreen';
import AddToolScreen from '../screens/tools/AddToolScreen';
import ToolDetailsScreen from '../screens/tools/ToolDetailsScreen';
import BookingsScreen from '../screens/bookings/BookingsScreen';
import PaymentSummaryScreen from '../screens/bookings/PaymentSummaryScreen';
import ReturnManagementScreen from '../screens/bookings/ReturnManagementScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import ReviewsScreen from '../screens/profile/ReviewsScreen';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const TAB_ICONS = {
  Home: 'home-outline',
  Explore: 'search-outline',
  'Add Tool': 'add-circle-outline',
  'My Bookings': 'calendar-outline',
  Profile: 'person-outline',
};

function BottomTabs() {
  const { colors, fontSizes } = useTheme();
  const { myBookings } = useBookings();

  const reminderCount = myBookings.filter((b) => {
    if (['completed', 'cancelled', 'rejected', 'pending'].includes(b.status)) return false;
    return isDueToday(b.dueDate) || isOverdue(b.dueDate, new Date(), b.status);
  }).length;

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryGreen,
        tabBarInactiveTintColor: colors.mutedText,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: fontSizes.xs, fontWeight: '600' },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name] || 'ellipse-outline'} size={size || 22} color={color} />
        ),
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Explore" component={ExploreScreen} />
      <Tabs.Screen name="Add Tool" component={AddToolScreen} />
      <Tabs.Screen
        name="My Bookings"
        component={BookingsScreen}
        options={reminderCount > 0 ? { tabBarBadge: reminderCount } : undefined}
      />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

const headerStyle = (colors) => ({
  backgroundColor: colors.card,
  borderBottomColor: colors.border,
});

export default function AppStack() {
  const { colors, fontSizes } = useTheme();
  const screenOptions = {
    headerStyle: headerStyle(colors),
    headerTintColor: colors.text,
    headerTitleStyle: { fontWeight: '700', fontSize: fontSizes.lg },
    contentStyle: { backgroundColor: colors.background },
  };

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="MainTabs" component={BottomTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="ToolDetails"
        component={ToolDetailsScreen}
        options={{ title: 'Tool Details' }}
      />
      <Stack.Screen
        name="EditTool"
        component={AddToolScreen}
        options={{ title: 'Edit Tool' }}
      />
      <Stack.Screen
        name="PaymentSummary"
        component={PaymentSummaryScreen}
        options={{ title: 'Payment Summary' }}
      />
      <Stack.Screen
        name="ReturnManagement"
        component={ReturnManagementScreen}
        options={{ title: 'Return & Condition' }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ title: 'Edit Profile' }}
      />
      <Stack.Screen
        name="Reviews"
        component={ReviewsScreen}
        options={{ title: 'Reviews' }}
      />
    </Stack.Navigator>
  );
}
