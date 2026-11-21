const { setOptionalHardwareFeatures } = require('../withOptionalHardwareFeatures');

describe('withOptionalHardwareFeatures', () => {
  it('adds screen.portrait and wifi as optional when no uses-feature tags exist', () => {
    const inputManifest = {
      manifest: {
        $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      },
    };

    const result = setOptionalHardwareFeatures(inputManifest);

    expect(result.manifest['uses-feature']).toEqual([
      {
        $: {
          'android:name': 'android.hardware.screen.portrait',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.wifi',
          'android:required': 'false',
        },
      },
    ]);
  });

  it('updates existing features to android:required="false" and avoids duplicates', () => {
    const inputManifest = {
      manifest: {
        $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
        'uses-feature': [
          {
            $: {
              'android:name': 'android.hardware.camera',
              'android:required': 'false',
            },
          },
          {
            $: {
              'android:name': 'android.hardware.screen.portrait',
              'android:required': 'true',
            },
          },
          {
            $: {
              'android:name': 'android.hardware.screen.portrait',
              'android:required': 'true',
            },
          },
        ],
      },
    };

    const result = setOptionalHardwareFeatures(inputManifest);

    expect(result.manifest['uses-feature']).toEqual([
      {
        $: {
          'android:name': 'android.hardware.camera',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.screen.portrait',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.wifi',
          'android:required': 'false',
        },
      },
    ]);
  });
});
