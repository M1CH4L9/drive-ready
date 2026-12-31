const { withDangerousMod, withAppBuildGradle } = require("expo/config-plugins");
const path = require("node:path");
const fs = require("node:fs");
module.exports = (config) => {
  config = withDangerousMod(config, [
    "ios",
    async (c) => {
      const { projectRoot } = c.modRequest;
      fs.copyFileSync(
        path.join(projectRoot, "build/starter.zip"),
        path.join(projectRoot, "modules/drive-packs/ios/starter.zip"),
      );
      return c;
    },
  ]);
  // React Native only tracks JS/TS by default. A data-only update must also rebuild Hermes.
  config = withAppBuildGradle(config, (c) => {
    const marker = "// Drive Ready bundle inputs";
    if (!c.modResults.contents.includes(marker)) {
      c.modResults.contents += `
${marker}
tasks.matching { it.name.startsWith("createBundle") && it.name.endsWith("JsAndAssets") }.configureEach {
    inputs.file(rootProject.file("../src/bank.json"))
    inputs.property("bankUrl", System.getenv("EXPO_PUBLIC_BANK_URL") ?: "")
}
`;
    }
    return c;
  });
  return withDangerousMod(config, [
    "android",
    async (c) => {
      const { projectRoot, platformProjectRoot } = c.modRequest;
      const dir = path.join(platformProjectRoot, "app/src/main/assets");
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(
        path.join(projectRoot, "build/starter.zip"),
        path.join(dir, "starter.zip"),
      );
      return c;
    },
  ]);
};
