// Kopierer editoren (index.html i roden af repoet) ind i programmet.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', '..', 'index.html');
const dir = path.join(__dirname, '..', 'app');
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(src, path.join(dir, 'index.html'));
console.log('Editoren er kopieret til app/index.html');
