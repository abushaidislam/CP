import cliPkg from "../package.json" with { type: "json" };

export const CLI_VERSION: string = cliPkg.version || "0.1.0";
