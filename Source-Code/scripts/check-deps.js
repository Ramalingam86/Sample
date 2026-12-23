const pkgs = [
  'expo',
  'react',
  'react-native',
  '@react-navigation/native',
  '@react-navigation/native-stack',
  '@react-navigation/bottom-tabs',
  '@react-native-async-storage/async-storage',
  '@react-native-community/datetimepicker',
  'expo-image-picker',
  'expo-notifications',
  'expo-status-bar',
  'react-native-safe-area-context',
  'react-native-screens',
  'react-native-gesture-handler',
  '@expo/vector-icons',
];
let missing = 0;
for (const pkg of pkgs) {
  try {
    require.resolve(pkg + '/package.json', { paths: [process.cwd()] });
    console.log('OK   ' + pkg);
  } catch (e) {
    console.log('MISS ' + pkg);
    missing += 1;
  }
}
process.exit(missing ? 1 : 0);
