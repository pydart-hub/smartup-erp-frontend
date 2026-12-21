import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "smartup-erp",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-21",
    compatibilityFlags: ["nodejs_compat"],
    placement: {
      mode: "smart",
    },
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.05,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      SMARTUP_R2: bindings.r2(),
      SMARTUP_KV: bindings.kv(),
      // Hyperdrive bindings will be enabled after provisioning IDs in Step 4:
      // HYPERDRIVE_STANDALONE: bindings.hyperdrive({ id: "<HYPERDRIVE_STANDALONE_ID>" }),
      // HYPERDRIVE_ENQUIRY: bindings.hyperdrive({ id: "<HYPERDRIVE_ENQUIRY_ID>" }),
      // HYPERDRIVE_LEVELUP: bindings.hyperdrive({ id: "<HYPERDRIVE_LEVELUP_ID>" }),
    },
  }),
});
