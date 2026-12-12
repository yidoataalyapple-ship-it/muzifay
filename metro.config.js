const { getDefaultConfig } = require('expo/metro-config');
const { resolve } = require('metro-resolver');

const config = getDefaultConfig(__dirname);

// Firebase ships dual ESM/CommonJS entry points. Resolve its internal
// @firebase packages consistently as ESM to avoid duplicate component
// registries (including the missing "auth" component error).
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@firebase/')) {
    return resolve({ ...context, isESMImport: true }, moduleName, platform);
  }

  return resolve(context, moduleName, platform);
};

module.exports = config;
