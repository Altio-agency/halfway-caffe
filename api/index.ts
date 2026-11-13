// Vercel serverless function: the whole Express API in one function, on the same origin as the static site.
import { createApp } from '../apps/api/src/app.js';

export default createApp();
