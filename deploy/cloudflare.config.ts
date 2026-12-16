const config = {
  worker: {
    name: "xpansly-landing",
    compatibilityDate: "2026-12-16",
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 0.01,
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
  },
};

export default config;
