module.exports = ({ config }) => {
  const androidMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const plugins = config.plugins || [];

  return {
    ...config,
    plugins: [
      ...plugins,
      [
        'react-native-maps',
        androidMapsApiKey ? { androidGoogleMapsApiKey: androidMapsApiKey } : {},
      ],
    ],
  };
};
