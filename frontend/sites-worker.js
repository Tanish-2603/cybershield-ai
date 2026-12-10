// Freebuff Sites worker: serve the built SPA and fall back to index.html.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
