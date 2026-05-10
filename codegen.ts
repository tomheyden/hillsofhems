import type { CodegenConfig } from "@graphql-codegen/cli";
import { config as loadEnv } from "dotenv";

// Load .env.local first (preferred for codegen), fall back to .env.
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

const domain = process.env.SHOPIFY_STORE_DOMAIN;
const version = process.env.SHOPIFY_STOREFRONT_API_VERSION ?? "2025-01";
const token = process.env.SHOPIFY_STOREFRONT_API_TOKEN;

if (!domain || !token) {
  // We still let codegen run in CI with a static schema file if you commit one.
  // For local dev, codegen against the live store. Fail fast with a clear hint.
  console.warn(
    "[codegen] SHOPIFY_STORE_DOMAIN / SHOPIFY_STOREFRONT_API_TOKEN are unset.\n" +
      "          Codegen will fail until they are present in .env.local.\n" +
      "          Copy .env.local.example -> .env.local and fill in the tokens.",
  );
}

const config: CodegenConfig = {
  overwrite: true,
  schema: [
    {
      [`https://${domain}/api/${version}/graphql.json`]: {
        headers: {
          "X-Shopify-Storefront-Access-Token": token ?? "",
          "content-type": "application/json",
        },
      },
    },
  ],
  documents: [
    "src/lib/shopify/queries/**/*.graphql",
    "src/lib/shopify/mutations/**/*.graphql",
  ],
  generates: {
    "src/lib/shopify/types.generated.ts": {
      plugins: [
        "typescript",
        "typescript-operations",
        "typescript-graphql-request",
      ],
      config: {
        scalars: {
          DateTime: "string",
          Decimal: "string",
          URL: "string",
          Money: "string",
          HTML: "string",
          JSON: "unknown",
          UnsignedInt64: "string",
        },
        avoidOptionals: { field: true },
        useTypeImports: true,
        enumsAsTypes: true,
      },
    },
  },
  ignoreNoDocuments: true,
};

export default config;
