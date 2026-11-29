// expo-av, SDK 58'deki expo-modules-core ile derlenmis eski siniflari referans aliyor.
// Uygulama yalnizca ses oynattigi icin bu siniflar calisma zamaninda kullanilmaz;
// R8'in "missing classes" hatasini dontwarn kurallariyla gecersiz kiliyoruz.
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RULES = [
  '# expo-av: SDK 58 expo-modules-core eski sinif referanslari (yalnizca video tam ekran / legacy tip saglayicilar)',
  '-dontwarn expo.modules.core.interfaces.services.KeepAwakeManager',
  '-dontwarn expo.modules.kotlin.types.AnyTypeProvider',
  '-dontwarn expo.modules.kotlin.types.LazyKType',
];

module.exports = function withR8DontWarn(appConfig) {
  return withDangerousMod(appConfig, [
    'android',
    async (config) => {
      const rulesPath = path.join(config.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      fs.mkdirSync(path.dirname(rulesPath), { recursive: true });
      const existing = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : '';
      if (!existing.includes('KeepAwakeManager')) {
        const prefix = existing && !existing.endsWith('\n') ? '\n' : '';
        fs.appendFileSync(rulesPath, `${prefix}${RULES.join('\n')}\n`);
      }
      return config;
    },
  ]);
};
