// The web build is served from a sub-path on GitHub Pages (/OpenLearningAlgos), set by WEB_BASE_URL in CI.
// Phone builds and local development use the root.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL || undefined },
});
