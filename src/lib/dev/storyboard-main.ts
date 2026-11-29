// Development only: the entry of the storyboard page. vite.config.ts serves /storyboard from a dev-server middleware
// (apply: 'serve'), so neither this page nor its code exists in a production build.
import './storyboard.css';
import { run } from './storyboard';

const status = document.querySelector('[data-status]')!;
run(document.querySelector<HTMLElement>('.sb .host')!, (s) => (status.textContent = s)).catch((e) => {
  status.textContent = String(e?.stack ?? e);
  console.error(e);
});
