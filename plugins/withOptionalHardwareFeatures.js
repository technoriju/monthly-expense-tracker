const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo Config Plugin to ensure hardware features are explicitly optional (android:required="false")
 * in AndroidManifest.xml so device compatibility is not restricted on Google Play Console.
 *
 * - android.hardware.screen.portrait: implied by android:screenOrientation="portrait"
 * - android.hardware.wifi: implied by android.permission.ACCESS_WIFI_STATE (from expo-network)
 */
const OPTIONAL_FEATURES = [
  'android.hardware.screen.portrait',
  'android.hardware.wifi',
];

function setOptionalHardwareFeatures(androidManifest) {
  const manifest = androidManifest.manifest;
  if (!manifest['uses-feature']) {
    manifest['uses-feature'] = [];
  }

  const existingFeatures = manifest['uses-feature'];

  for (const featureName of OPTIONAL_FEATURES) {
    const existing = existingFeatures.find(
      (f) => f.$ && f.$['android:name'] === featureName
    );

    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      existingFeatures.push({
        $: {
          'android:name': featureName,
          'android:required': 'false',
        },
      });
    }
  }

  // Deduplicate in case of duplicate uses-feature entries
  const seen = new Set();
  manifest['uses-feature'] = existingFeatures.filter((f) => {
    const name = f.$ && f.$['android:name'];
    if (!name) return true;
    if (seen.has(name)) return false;
    seen.add(name);
    return true;
  });

  return androidManifest;
}

const withOptionalHardwareFeatures = (config) => {
  return withAndroidManifest(config, (config) => {
    config.modResults = setOptionalHardwareFeatures(config.modResults);
    return config;
  });
};

module.exports = withOptionalHardwareFeatures;
module.exports.setOptionalHardwareFeatures = setOptionalHardwareFeatures;
