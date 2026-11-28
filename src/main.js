import './ui/styles.css';
import { createRouter } from './ui/router.js';
import { store } from './ui/store.js';
import * as bitten from './ui/screens/bitten.js';
import * as emergency from './ui/screens/emergency.js';
import * as region from './ui/screens/region.js';
import * as photo from './ui/screens/photo.js';
import * as result from './ui/screens/result.js';
import * as evaluation from './ui/screens/evaluation.js';
import * as benchmark from './ui/screens/benchmark.js';
import * as about from './ui/screens/about.js';

const router = createRouter({
  container: document.getElementById('main'),
  routes: { bitten, emergency, region, photo, result, evaluation, benchmark, about },
  titles: {
    bitten: 'Start',
    emergency: 'Emergency first aid',
    region: 'Region',
    photo: 'Photo',
    result: 'Result',
    evaluation: 'Evaluation',
    benchmark: 'Run benchmark',
    about: 'About',
  },
});

// Header chip mirrors the current mode so judges always know what they are seeing.
const chip = document.getElementById('mode-chip');
store.subscribe(({ mode }) => {
  chip.textContent = mode === 'live' ? 'Live mode: your Gemini key' : 'Demo mode: recorded outputs';
  chip.classList.toggle('chip--live', mode === 'live');
  chip.classList.toggle('chip--demo', mode !== 'live');
});

router.show();
