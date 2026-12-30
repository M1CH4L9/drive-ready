const { withDangerousMod } = require("expo/config-plugins");
const path = require("node:path");
const fs = require("node:fs");
module.exports = (config) =>
  withDangerousMod(config, [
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
