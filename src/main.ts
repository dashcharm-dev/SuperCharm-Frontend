import { createApp } from 'vue';
import App from './App.vue';
import './styles/legacy.css';
import './styles/motion.css';

createApp(App).mount('#app');

window.addEventListener(
  'keydown',
  (event) => {
    if (event.key !== 'F5' || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (event.repeat || !document.fullscreenEnabled) return;

    const toggle = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    toggle.catch((error) => console.warn('Fullscreen toggle failed', error));
  },
  true,
);
