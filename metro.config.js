const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Firebase ships dual ESM/CommonJS entry points. Keep Expo's resolver chain
// intact while forcing @firebase packages to share a single ESM instance.
// Calling metro-resolver directly here bypasses that chain and can split the
// Firebase component registry, causing "Component auth has not been registered".
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@firebase/')) {
    return context.resolveRequest(
      { ...context, isESMImport: true },
      moduleName,
      platform
    );
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
