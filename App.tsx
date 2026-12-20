import React from 'react';
import {StatusBar} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {LogVisitScreen} from './src/screens/LogVisitScreen';
import {VisitsScreen} from './src/screens/VisitsScreen';
import {VisitsProvider} from './src/state/VisitsProvider';

export type RootStackParamList = {Visits: undefined; LogVisit: undefined};
const Stack = createNativeStackNavigator<RootStackParamList>();

function App() {
  return <SafeAreaProvider><StatusBar barStyle="dark-content" /><VisitsProvider><NavigationContainer><Stack.Navigator>
    <Stack.Screen name="Visits" component={VisitsScreen} options={{title: "Today's visits"}} />
    <Stack.Screen name="LogVisit" component={LogVisitScreen} options={{title: 'Log a visit'}} />
  </Stack.Navigator></NavigationContainer></VisitsProvider></SafeAreaProvider>;
}

export default App;
