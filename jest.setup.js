/* eslint-env jest */

jest.mock(
  '@react-native-async-storage/async-storage',
  () => {
    const storage = new Map();
    const asyncStorage = {
      getItem: jest.fn(async key => storage.get(key) ?? null),
      setItem: jest.fn(async (key, value) => {
        storage.set(key, value);
      }),
      removeItem: jest.fn(async key => {
        storage.delete(key);
      }),
      clear: jest.fn(async () => {
        storage.clear();
      }),
      getAllKeys: jest.fn(async () => Array.from(storage.keys())),
    };

    return {__esModule: true, default: asyncStorage};
  },
);
jest.mock(
  '@react-native-community/netinfo',
  () => require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    NavigationContainer: ({children}) => React.createElement(React.Fragment, null, children),
    useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
  };
});
jest.mock('@react-navigation/native-stack', () => {
  const React = require('react');
  return {
    createNativeStackNavigator: () => ({
      Navigator: ({children}) => React.createElement(React.Fragment, null, children),
      Screen: ({component: Component, ...props}) =>
        Component ? React.createElement(Component, props) : null,
    }),
  };
});
jest.mock('uuid', () => ({v4: jest.fn(() => 'test-uuid')}));
