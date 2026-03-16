import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: '#1A1A1A' },
        headerStyle: { backgroundColor: '#2A2A2A' },
        headerTintColor: '#F59E0B',
        headerTitleStyle: { color: '#E6EDF3' },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="users"
        options={{
          title: 'Manage Users',
          headerStyle: { backgroundColor: '#2A2A2A' },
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
