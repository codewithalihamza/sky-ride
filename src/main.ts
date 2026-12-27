import './style.css';
import { Game } from './core/game';
const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing app root');
void new Game(root).init();
