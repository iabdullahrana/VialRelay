import { getServerlessHandler } from '../dist/app.factory.js';

export default async function handler(req, res) {
  const app = await getServerlessHandler();
  return app(req, res);
}
