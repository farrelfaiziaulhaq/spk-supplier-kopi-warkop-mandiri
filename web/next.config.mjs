const forwarded =
  process.env.CODESPACE_NAME &&
  `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || "app.github.dev"}`;
export default {
  allowedDevOrigins: forwarded ? [forwarded] : [],
  devIndicators: false,
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
    serverActions: { allowedOrigins: forwarded ? [forwarded] : [] },
  },
};
