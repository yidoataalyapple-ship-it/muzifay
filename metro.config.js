const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Firebase Auth can fail to register when Metro resolves both ESM and CJS
// package entry points. Keep the CommonJS entry available and disable
// package-exports resolution for a single consistent Firebase module instance.
if (!config.resolver.sourceExts.includes('cjs')) {
  config.resolver.sourceExts.push('cjs');
}

config.resolver.unstable_enablePackageExports = false;

module.exports = config;
