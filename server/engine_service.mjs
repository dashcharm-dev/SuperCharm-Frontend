// Compatibility entry point for npm run engine:* and automatic local startup.
import { pathToFileURL } from 'node:url';
import { engineEntry, engineEnvironment } from './engine_paths.mjs';

Object.assign(process.env, engineEnvironment());
const { main } = await import(pathToFileURL(engineEntry).href);
main();
