// ─────────────────────────────────────────────────────────
// App.js — Shama Bird Identifier
// ─────────────────────────────────────────────────────────

import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';

import RecordScreen from './screen/RecordScreen';
import ResultScreen from './screen/ResultScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: '#FDF8F2' },
          gestureEnabled: true,
          // Smooth slide transition
          transitionSpec: {
            open:  { animation: 'timing', config: { duration: 380 } },
            close: { animation: 'timing', config: { duration: 300 } },
          },
          cardStyleInterpolator: ({ current, next, layouts }) => ({
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange:  [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
              opacity: current.progress.interpolate({
                inputRange:  [0, 0.5, 1],
                outputRange: [0, 0.8, 1],
              }),
            },
            overlayStyle: {
              opacity: current.progress.interpolate({
                inputRange:  [0, 1],
                outputRange: [0, 0.08],
              }),
            },
          }),
        }}
      >
        <Stack.Screen
          name="Record"
          component={RecordScreen}
          options={{ title: 'Shama — Record' }}
        />
        <Stack.Screen
          name="Result"
          component={ResultScreen}
          options={{ title: 'Shama — Result' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}