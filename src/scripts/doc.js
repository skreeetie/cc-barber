import { initHeader, initMenu } from './header.js';
import { initHours } from './hours.js';
import { $$ } from './dom.js';

window.__ready = true;
$$('[data-fall]').forEach((el) => el.removeAttribute('data-fall'));
initHeader();
initMenu();
initHours();
