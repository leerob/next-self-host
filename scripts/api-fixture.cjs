// Optional benchmark preload for both checkouts. No external requests or API keys.
const catalog = require(process.env.CATALOG_FILE);
const original = globalThis.fetch;
globalThis.fetch = async function (input, init) {
  const url = new URL(input.url || input);
  if (url.origin !== 'https://api.vercel.app') return original(input, init);
  const id = url.pathname.split('/')[2];
  await new Promise((resolve) =>
    setTimeout(resolve, Number(process.env.DELAY ?? 50))
  );
  return Response.json(id ? catalog[Number(id) - 1] : catalog);
};
