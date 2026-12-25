import sharp from 'sharp';
import {mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
// Use pixel-aligned lettering at 16px and sample the full master at 32px and up.
const icon = await sharp('public/inkstone.svg').png().toBuffer();
await mkdir('build/icon.iconset',{recursive:true});
for(const size of [16,32,128,256,512]){
  const source = size === 16 ? 'public/inkstone-16.svg' : icon;
  await sharp(source).resize(size,size).png().toFile(`build/icon.iconset/icon_${size}x${size}.png`);
  await sharp(icon).resize(size*2,size*2).png().toFile(`build/icon.iconset/icon_${size}x${size}@2x.png`);
}
execFileSync('iconutil',['-c','icns','build/icon.iconset','-o','build/icon.icns']);
await sharp(icon).resize(512,512).png().toFile('build/icon.png');
const background = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#f3f4ef"/><text x="320" y="66" text-anchor="middle" font-family="Helvetica" font-size="30" font-weight="600" fill="#365643">Inkstone</text><text x="320" y="100" text-anchor="middle" font-family="Helvetica" font-size="14" fill="#7b887a">A quiet place for your words.</text><path d="M288 205h64m-14-14 14 14-14 14" fill="none" stroke="#99ab92" stroke-width="3" stroke-linecap="round"/><text x="320" y="355" text-anchor="middle" font-family="Helvetica" font-size="14" fill="#596a55">Drag Inkstone into Applications to install.</text></svg>`;
await sharp(Buffer.from(background)).png().toFile('build/dmg-background.png');
await rm('build/icon.iconset',{recursive:true});
console.log('Generated application icon and drag-to-install background.');
