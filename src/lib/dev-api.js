import { loadEnv } from 'vite';

/** Подключает api/booking.js к `npm run dev`, чтобы форма работала и без Vercel. */
export const devApi = () => ({
  name: 'dev-api',
  apply: 'serve',
  configureServer(server) {
    Object.assign(process.env, loadEnv('development', process.cwd(), ['SMTP_', 'BOOKING_']));
    server.middlewares.use('/api/booking', async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const { POST } = await server.ssrLoadModule('/api/booking.js');
      const response = req.method === 'POST'
        ? await POST(new Request(`http://${req.headers.host}/api/booking`, { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }))
        : new Response(null, { status: 405 });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    });
  },
});
