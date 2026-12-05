// Generates the app icons from one SVG design (run: npm run icons).
// The design is the gold snowflake from the reference header on pine green,
// with a small cranberry bonbon in the centre. Outputs are committed.
import { writeFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const PINE = '#1E3528'
const GOLD = '#D9A441'
const CRANBERRY = '#A8262C'

// scale: how large the snowflake is relative to the 100x100 canvas.
// rounded: corner radius for the favicon (installed icons are masked by the OS).
function iconSvg({ scale, rounded = 0 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="100" height="100">
  <rect x="-50" y="-50" width="100" height="100" rx="${rounded}" fill="${PINE}"/>
  <g transform="scale(${scale})" stroke="${GOLD}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M0,-28 V28 M-24,-14 L24,14 M-24,14 L24,-14"/>
    <path d="M-6,-22 L0,-16 L6,-22 M-6,22 L0,16 L6,22 M-22,-5 L-14,-8 L-16,-16 M22,5 L14,8 L16,16 M-22,5 L-14,8 L-16,16 M22,-5 L14,-8 L16,-16"/>
  </g>
  <circle r="${(7.5 * scale).toFixed(2)}" fill="${CRANBERRY}" stroke="${GOLD}" stroke-width="${(2 * scale).toFixed(2)}"/>
  <circle cx="${(-2.4 * scale).toFixed(2)}" cy="${(-2.4 * scale).toFixed(2)}" r="${(1.8 * scale).toFixed(2)}" fill="#F6EEDC" opacity="0.75"/>
</svg>
`
}

const anyIcon = iconSvg({ scale: 1.45 })
// Maskable: the whole snowflake stays inside the central 80 % safe zone
// (circle of radius 40); the farthest point is ~31 units from the centre.
const maskableIcon = iconSvg({ scale: 1.1 })
const favicon = iconSvg({ scale: 1.5, rounded: 18 })

await mkdir('public/icons', { recursive: true })
await writeFile('public/favicon.svg', favicon)
await writeFile('public/icons/icon.svg', anyIcon)
await writeFile('public/icons/icon-maskable.svg', maskableIcon)

const jobs = [
  [anyIcon, 180, 'public/icons/apple-touch-icon-180.png'],
  [anyIcon, 192, 'public/icons/icon-192.png'],
  [anyIcon, 512, 'public/icons/icon-512.png'],
  [maskableIcon, 512, 'public/icons/icon-maskable-512.png'],
  [favicon, 32, 'public/favicon-32.png'],
]
for (const [svg, size, out] of jobs) {
  await sharp(Buffer.from(svg), { density: (72 * size) / 100 })
    .resize(size, size)
    // iOS shows transparency as black, so flatten the touch/app icons.
    .flatten(out.includes('favicon') ? false : { background: PINE })
    .png({ compressionLevel: 9 })
    .toFile(out)
  console.log('wrote', out)
}
