const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
config.resolver.blockList =
  /[/\\](?:\.tools|android[/\\]build|android[/\\]app[/\\]build|build[/\\]media)[/\\]/;
module.exports = config;
