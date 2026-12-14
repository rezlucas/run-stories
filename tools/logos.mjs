// Atualiza logos/logos.json com as imagens da pasta logos/. Rodar com: node tools/logos.mjs
import {readdirSync, writeFileSync} from 'node:fs';
const dir = new URL('../logos/', import.meta.url);
const files = readdirSync(dir).filter(f => /\.(png|jpe?g|webp|svg|mp4|webm)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
const list = files.map(file => ({file, name: file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim(), ...(/\.(mp4|webm)$/i.test(file) ? {video: true} : {})}));
writeFileSync(new URL('logos.json', dir), JSON.stringify(list, null, 1) + '\n');
console.log(`${list.length} logo(s): ${list.map(l => l.name).join(', ') || '—'}`);
