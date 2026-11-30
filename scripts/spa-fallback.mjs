// GitHub Pages serves 404.html for unknown paths; a copy of index.html lets deep links like /atlas/mango load the app.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
console.log('dist/404.html written');
