const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Firebase's React Native Auth entry is CommonJS. Resolve every internal
// @firebase dependency through CommonJS as well: mixing it with the ESM app
// registry makes initializeAuth fail with "Component auth has not been
// registered yet" in Android release bundles.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@firebase/')) {
    return context.resolveRequest(
      { ...context, isESMImport: false },
      moduleName,
      platform
    );
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
