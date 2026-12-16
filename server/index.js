import { createApiApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const app = createApiApp();

app.listen(PORT, () => {
  console.log(`[Brasa & Olivo API] Listening on http://127.0.0.1:${PORT}`);
});
