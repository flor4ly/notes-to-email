import dotenv from 'dotenv';
dotenv.config();
import { createServer } from './server.js';

const port = process.env.PORT ? Number(process.env.PORT) : 4000;
const app = createServer();

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on http://localhost:${port}`);
});


