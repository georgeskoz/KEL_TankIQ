import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: '#5A5A5A' },
        headerStyle: { backgroundColor: '#4A4A4A' },
        headerTintColor: '#F59E0B',
        headerTitleStyle: { color: '#E6EDF3' },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="users"
        options={{
          title: 'Manage Users',
          headerStyle: { backgroundColor: '#4A4A4A' },
          headerTintColor: '#F59E0B',
          headerTitleStyle: { color: '#E6EDF3', fontFamily: 'IBMPlexMono_700Bold' },
        }}
      />
      <Stack.Screen
        name="install-device"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
