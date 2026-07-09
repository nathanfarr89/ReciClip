module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    // Lets Drizzle's Expo SQLite migrator `import` a .sql file's raw text
    // directly, so generated migrations can ship inside the JS bundle.
    plugins: [["inline-import", { extensions: [".sql"] }]],
  };
};
