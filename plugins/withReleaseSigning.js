/**
 * Signs release builds with the upload key when CI provides it.
 * Reads STEPWISE_KEYSTORE (path), STEPWISE_KEYSTORE_PASSWORD and STEPWISE_KEY_ALIAS from the
 * environment at Gradle time; without them, release builds keep the template's debug signing,
 * so local and fork builds still work.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const BLOCK = `
        release {
            if (System.getenv("STEPWISE_KEYSTORE")) {
                storeFile file(System.getenv("STEPWISE_KEYSTORE"))
                storePassword System.getenv("STEPWISE_KEYSTORE_PASSWORD")
                keyAlias System.getenv("STEPWISE_KEY_ALIAS")
                keyPassword System.getenv("STEPWISE_KEYSTORE_PASSWORD")
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (!g.includes('STEPWISE_KEYSTORE')) {
      g = g.replace(/signingConfigs\s*\{/, (m) => m + BLOCK);
      // In buildTypes.release, use the release config when a keystore is given.
      g = g.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/, '$1signingConfig System.getenv("STEPWISE_KEYSTORE") ? signingConfigs.release : signingConfigs.debug');
    }
    cfg.modResults.contents = g;
    return cfg;
  });
};
