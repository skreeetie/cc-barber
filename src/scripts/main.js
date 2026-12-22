import { initFall } from './fall.js';
import { initHeader, initMenu } from './header.js';
import { initSliders } from './slider.js';
import { initBooking } from './booking.js';
import { initRoute } from './route.js';
import { initHours } from './hours.js';

window.__ready = true;
initFall();
initHeader();
initMenu();
initHours();
initSliders();
initBooking();
initRoute();
