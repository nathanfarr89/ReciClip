// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Drizzle's Expo SQLite migrator imports .sql migration files directly;
// Metro doesn't recognize that extension by default.
config.resolver.sourceExts.push("sql");

module.exports = config;
