const { withPodfile } = require('@expo/config-plugins');

const STATIC_FRAMEWORK_DECLARATION = '$RNGoogleMobileAdsAsStaticFramework = true';

// react-native-google-mobile-ads requires this override when CocoaPods uses
// static frameworks. Keep it in the generated Podfile so EAS builds embed the
// library with the same linkage as the rest of the iOS dependencies.
module.exports = function withGoogleMobileAdsStaticFramework(config) {
  return withPodfile(config, (podfileConfig) => {
    if (!podfileConfig.modResults.contents.includes(STATIC_FRAMEWORK_DECLARATION)) {
      podfileConfig.modResults.contents = `${STATIC_FRAMEWORK_DECLARATION}\n${podfileConfig.modResults.contents}`;
    }
    return podfileConfig;
  });
};
