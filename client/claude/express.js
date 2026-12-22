// The few parts of Express that server/src/routes uses, for running those routes where Express can't:
// inside the page (backend.js) and on Cloudflare (server/worker/index.js).
const pattern = (path) => new RegExp(`^${path.replace(/\/$/, '').replace(/:(\w+)/g, '(?<$1>[^/]+)')}/?$`);

function Router() {
  const layers = [];
  const router = {
    use: (...handlers) => layers.push({ handlers }),
    async handle(req) {
      const res = {
        code: 200,
        done: false,
        status(code) {
          this.code = code;
          return this;
        },
        json(body) {
          this.body = body;
          this.done = true;
        },
        end() {
          this.done = true;
        },
      };
      for (const layer of layers) {
        if (layer.method && layer.method !== req.method) continue;
        const match = layer.pattern ? layer.pattern.exec(req.path) : { groups: {} };
        if (!match) continue;
        req.params = Object.fromEntries(Object.entries(match.groups ?? {}).map(([k, v]) => [k, decodeURIComponent(v)]));
        for (const handler of layer.handlers) {
          let goOn = false;
          await handler(req, res, (err) => {
            if (err) throw err;
            goOn = true;
          });
          if (res.done) return res;
          if (!goOn) throw new Error(`${req.method} ${req.path} never answered`);
        }
      }
      res.status(404).json({ error: 'Not found' });
      return res;
    },
  };
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    router[method] = (path, ...handlers) =>
      layers.push({ method: method.toUpperCase(), pattern: pattern(path), handlers });
  }
  return router;
}

export default { Router };
