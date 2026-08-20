import { Stack } from 'expo-router';

// AuthLayout component defines a stack navigator layout for authentication-related screens
export default function AuthLayout() {
  return (
    // Render a Stack navigator that wraps child screens
    // The header (top navigation bar) is hidden for all screens in this stack
    <Stack screenOptions={{ headerShown: false }} />
  );
}

