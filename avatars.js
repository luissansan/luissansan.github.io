// Retratos vectoriales originales para el perfil de Circuito.
// Cada uno es un busto circular: pelo por detrás y por delante, cara, ropa y accesorio.

const FACE = 'M64 40C86 40 100 54 100 72C100 94 86 110 64 112C42 110 28 94 28 72C28 54 42 40 64 40Z'

function eyes(skin, color, y) {
  const lift = y - 66
  return `
    <ellipse cx="49" cy="${66 + lift}" rx="7.6" ry="8.4" fill="#fff"/>
    <ellipse cx="81" cy="${66 + lift}" rx="7.6" ry="8.4" fill="#fff"/>
    <ellipse cx="50.2" cy="${67.6 + lift}" rx="4.3" ry="4.8" fill="${color}"/>
    <ellipse cx="82.2" cy="${67.6 + lift}" rx="4.3" ry="4.8" fill="${color}"/>
    <circle cx="51.8" cy="${65.4 + lift}" r="1.8" fill="#fff"/>
    <circle cx="83.8" cy="${65.4 + lift}" r="1.8" fill="#fff"/>
    <circle cx="48.6" cy="${69 + lift}" r="0.8" fill="#fff" opacity=".8"/>
    <circle cx="80.6" cy="${69 + lift}" r="0.8" fill="#fff" opacity=".8"/>
    <path d="M41.6 ${62 + lift}c2.4-5.2 11.2-6.2 15-.8" fill="${skin}"/>
    <path d="M73.6 ${62 + lift}c2.4-5.2 11.2-6.2 15-.8" fill="${skin}"/>`
}

function brows(color, y) {
  return `
    <path d="M40 ${y + 2}c4.2-5 11.4-5.4 16-1" fill="none" stroke="${color}" stroke-width="2.7" stroke-linecap="round"/>
    <path d="M72 ${y + 1}c4.4-4.2 12-3.6 16 1.4" fill="none" stroke="${color}" stroke-width="2.7" stroke-linecap="round"/>`
}

function smile(y) {
  return `
    <path d="M50 ${y}c3.6 9.2 24.4 9.2 28 0" fill="#e15d68"/>
    <path d="M54.5 ${y + 0.6}c2.4 4.2 16.6 4.2 19.2 0" fill="#fff"/>
    <path d="M51.5 ${y - 0.4}c4.2-2.2 20.6-2.2 25 0.4" fill="none" stroke="#c44754" stroke-width="1.5" stroke-linecap="round"/>`
}

function nose(shadow, y) {
  return `<path d="M64 ${y}c2.6 4 1.4 6.6-1.5 7.6" fill="none" stroke="${shadow}" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`
}

function body({ skin, shadow, shirt, collar }) {
  return `
    <ellipse cx="26" cy="74" rx="7.5" ry="9.5" fill="${skin}"/>
    <ellipse cx="102" cy="74" rx="7.5" ry="9.5" fill="${skin}"/>
    <ellipse cx="26.5" cy="75" rx="3.3" ry="5.4" fill="${shadow}" opacity=".38"/>
    <ellipse cx="101.5" cy="75" rx="3.3" ry="5.4" fill="${shadow}" opacity=".38"/>
    <path d="M52 98c1.6 14 1 24 0 34h24c-1-10-1.6-20 0-34z" fill="${skin}"/>
    <path d="M-6 168C14 122 34 112 64 112c30 0 50 10 70 56v8H-6z" fill="${shirt}"/>
    <path d="M48 118c8 12 24 12 32 0" fill="none" stroke="${collar}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
    <path d="${FACE}" fill="${skin}"/>
    <ellipse cx="44" cy="82" rx="7.2" ry="3.6" fill="#ef8d88" opacity=".42"/>
    <ellipse cx="84" cy="82" rx="7.2" ry="3.6" fill="#ef8d88" opacity=".42"/>`
}

function glasses(kind) {
  if (kind === 'pink') {
    return `
      <g fill="none" stroke="#e56fa0" stroke-width="2.8" stroke-linecap="round">
        <circle cx="49" cy="66" r="12"/>
        <circle cx="81" cy="66" r="12"/>
        <path d="M61 66h8"/>
        <path d="M37 64c-4 .2-8 2.4-11 5"/>
        <path d="M93 64c4 .2 8 2.4 11 5"/>
      </g>
      <ellipse cx="44.5" cy="62" rx="4" ry="2.2" fill="#fff" opacity=".4"/>
      <ellipse cx="76.5" cy="62" rx="4" ry="2.2" fill="#fff" opacity=".4"/>`
  }
  if (kind === 'rect') {
    return `
      <g fill="none" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <rect x="36" y="56" width="24" height="18" rx="3.5"/>
        <rect x="70" y="56" width="24" height="18" rx="3.5"/>
        <path d="M60 65h10"/>
        <path d="M36 63H28"/>
        <path d="M94 63h8"/>
      </g>
      <path d="M40 59h8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
      <path d="M74 59h8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`
  }
  if (kind === 'round') {
    return `
      <g fill="none" stroke="#3f7594" stroke-width="2.8" stroke-linecap="round">
        <circle cx="49" cy="66" r="12"/>
        <circle cx="81" cy="66" r="12"/>
        <path d="M61 66h8"/>
        <path d="M37 64c-3 1-7 3-10 6"/>
        <path d="M93 64c3 1 7 3 10 6"/>
      </g>
      <ellipse cx="44.5" cy="62" rx="3.6" ry="2" fill="#fff" opacity=".35"/>
      <ellipse cx="76.5" cy="62" rx="3.6" ry="2" fill="#fff" opacity=".35"/>`
  }
  return ''
}

function mustache(color) {
  return `<path d="M46 80c6-2 10 1 18 4 8-3 12-6 18-4-2 6-10 9-18 8-8 1-16-2-18-8z" fill="${color}"/>`
}

function beard(color) {
  return `
    <path d="M38 98c2 16 12 26 26 28s26-10 28-26c-8 6-16 8-28 8s-20-3-26-10z" fill="${color}"/>
    <path d="M42 96c6 5 12 7 22 7s16-2 22-7c-6 2-12 3-22 3s-16-1-22-3z" fill="${color}"/>`
}

function portrait(bg, layers) {
  return `<svg viewBox="0 0 128 128" aria-hidden="true"><defs><clipPath id="av-__ID__-__N__"><circle cx="64" cy="64" r="64"/></clipPath></defs><g clip-path="url(#av-__ID__-__N__)"><rect width="128" height="128" fill="${bg}"/>${layers}<circle cx="64" cy="64" r="63" fill="none" stroke="#1b2436" stroke-width="2" opacity=".12"/></g></svg>`
}

const cinta = portrait('#F8D9C8', `
  <path d="M16 96C12 52 26 8 64 8c38 0 54 44 50 90l-6 40h-16l4-36c6-28 2-52-12-64 8 10 10 28 6 48l-6 52H68l2-44c2-20-2-36-10-46 4 16 2 32-2 48l-4 42H40l6-48c4-22 2-42-6-54-8 14-12 36-8 62l-4 40H14z" fill="#342824"/>
  ${body({ skin: '#F0C2A0', shadow: '#D9A284', shirt: '#E36B6B', collar: '#C45458' })}
  ${eyes('#F0C2A0', '#3A2A22', 66)}
  ${brows('#342824', 54)}
  ${nose('#D9A284', 74)}
  ${smile(86)}
  <path d="M34 58C42 42 52 36 66 36c16 0 28 8 34 22-8-8-18-8-26-2-6 4-12 2-16-2-6 4-14 6-22 4-2-8-6-16-10-22z" fill="#342824"/>
  <path d="M32 52c12-12 28-16 44-12 14 4 24 12 30 22-10-6-20-8-30-6-10 2-16 0-22-4-8 2-16 2-22 0z" fill="#2E9A62"/>
  <path d="M42 46c14-6 28-6 40-1" fill="none" stroke="#b6ebc8" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
  <path d="M96 58c4 1 8 4 8 8-5 1-8-1-10-4-1-2 0-4 2-4z" fill="#237A48"/>
  <circle cx="24" cy="86" r="3.5" fill="#f0d056" stroke="#c4a23a" stroke-width=".8"/>
  <circle cx="104" cy="86" r="3.5" fill="#f0d056" stroke="#c4a23a" stroke-width=".8"/>
`)

const bigote = portrait('#D9E6F7', `
  <path d="M22 78c2-34 16-60 42-62 28-2 46 18 46 52 0 10-2 18-4 24-8-6-14-8-22-6-6 2-14 0-20-4-8 2-16 6-24 10-8-4-14-8-18-14z" fill="#2C241F"/>
  <path d="M24 72c2 16 6 28 8 36-8-2-12-12-14-24 1-6 3-10 6-12z" fill="#2C241F"/>
  <path d="M104 72c-2 16-6 28-8 36 8-2 12-12 14-24-1-6-3-10-6-12z" fill="#2C241F"/>
  ${body({ skin: '#F6D2B6', shadow: '#E2B79A', shirt: '#EFE4D4', collar: '#D3C3AE' })}
  ${eyes('#F6D2B6', '#3A2A22', 66)}
  ${brows('#2C241F', 54)}
  ${nose('#E2B79A', 74)}
  ${mustache('#3A302A')}
  ${smile(90)}
  <path d="M36 50c6-16 16-24 30-24 16 0 28 10 32 26-8-8-18-10-26-6-6 2-12 0-16-3-6 2-12 4-20 7z" fill="#2C241F"/>
  <path d="M76 22c10 2 16 10 18 18" fill="none" stroke="#6a5e54" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>
`)

const gafas = portrait('#F8DCEC', `
  <circle cx="64" cy="24" r="15" fill="#6B3A2A"/>
  <ellipse cx="64" cy="34" rx="13" ry="7" fill="#5A2E22"/>
  <path d="M30 70C30 36 44 20 64 20c20 0 36 16 36 50-8-8-18-10-28-6-6 2-12 0-16-4-8 2-16 4-24 8-2-10-4-18-4-28z" fill="#6B3A2A"/>
  ${body({ skin: '#F8D5C4', shadow: '#E3B8A6', shirt: '#4F8FA8', collar: '#3E758C' })}
  ${eyes('#F8D5C4', '#2F6B4A', 66)}
  ${brows('#6B3A2A', 54)}
  ${nose('#E3B8A6', 74)}
  ${smile(86)}
  <path d="M36 56c8-14 16-20 28-20 14 0 24 8 30 20-8-6-16-6-22-2-6 4-12 2-16-2-8 2-14 4-20 4z" fill="#6B3A2A"/>
  ${glasses('pink')}
  <path d="M56 114c5 8 11 8 16 0" fill="none" stroke="#e6c15a" stroke-width="1.7" stroke-linecap="round"/>
  <circle cx="64" cy="124" r="2.3" fill="#e6c15a"/>
`)

const gorra = portrait('#F6E6C4', `
  <path d="M26 76c2-20 8-40 20-50 4 14 14 22 22 22s16-8 20-22c12 10 20 30 22 52-10 8-24 12-42 12s-32-4-42-14z" fill="#2A1A12"/>
  ${body({ skin: '#C68642', shadow: '#A86C32', shirt: '#F09A3A', collar: '#D8832A' })}
  <path d="M32 60C36 28 50 14 70 14c22 0 34 16 32 44-14-12-28-14-42-8-12 5-20 8-28 10z" fill="#2E7D4F"/>
  <ellipse cx="64" cy="56" rx="44" ry="9" fill="#256B42"/>
  <ellipse cx="64" cy="60" rx="36" ry="4.5" fill="#1B5534"/>
  <circle cx="88" cy="28" r="3.2" fill="#1E5A36"/>
  <path d="M56 20c12-2 22 2 30 9" fill="none" stroke="#7dcea0" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
  <path d="M30 64c1 12 4 20 7 24-6-2-10-10-12-18 1-3 3-5 5-6z" fill="#2A1A12"/>
  <path d="M98 64c-1 12-4 20-7 24 6-2 10-10 12-18-1-3-3-5-5-6z" fill="#2A1A12"/>
  ${eyes('#C68642', '#3A2418', 74)}
  ${brows('#2A1A12', 66)}
  ${nose('#A86C32', 82)}
  ${smile(94)}
`)

const rizos = portrait('#FDE0D2', `
  <g fill="#E15A32">
    <circle cx="34" cy="42" r="14"/>
    <circle cx="52" cy="24" r="16"/>
    <circle cx="76" cy="20" r="17"/>
    <circle cx="98" cy="34" r="15"/>
    <circle cx="110" cy="56" r="13"/>
    <circle cx="20" cy="60" r="13"/>
    <circle cx="22" cy="80" r="12"/>
    <circle cx="108" cy="78" r="12"/>
    <circle cx="28" cy="98" r="11"/>
    <circle cx="102" cy="100" r="11"/>
  </g>
  <g fill="#C94422">
    <circle cx="46" cy="30" r="8"/>
    <circle cx="70" cy="26" r="8"/>
    <circle cx="92" cy="42" r="7"/>
  </g>
  ${body({ skin: '#E7B48C', shadow: '#D09A72', shirt: '#7B5EA7', collar: '#654C8C' })}
  ${eyes('#E7B48C', '#2A5A8A', 66)}
  ${brows('#C94422', 54)}
  ${nose('#D09A72', 74)}
  ${smile(86)}
  <g fill="#E15A32">
    <circle cx="42" cy="50" r="8"/>
    <circle cx="58" cy="44" r="7"/>
    <circle cx="78" cy="46" r="8"/>
    <circle cx="92" cy="54" r="6.5"/>
  </g>
  <g fill="#C4845A">
    <circle cx="44" cy="78" r="1.15"/>
    <circle cx="48" cy="81" r=".9"/>
    <circle cx="41" cy="82" r=".8"/>
    <circle cx="82" cy="78" r="1.15"/>
    <circle cx="86" cy="81" r=".9"/>
    <circle cx="89" cy="77" r=".8"/>
  </g>
  <circle cx="24" cy="88" r="3.6" fill="#f0d056" stroke="#c4a23a" stroke-width=".8"/>
  <circle cx="104" cy="88" r="3.6" fill="#f0d056" stroke="#c4a23a" stroke-width=".8"/>
`)

const lentes = portrait('#D5E2F4', `
  <path d="M28 68C30 34 46 16 70 18c22 2 34 20 32 48-8-14-20-18-34-14-10 2-18 6-28 16-4-8-8-16-12-24 2 8 4 16 6 24z" fill="#1C140F"/>
  ${body({ skin: '#8D5A3C', shadow: '#744830', shirt: '#314E7A', collar: '#283F64' })}
  <path d="M50 114l14 16 14-16-6-2-8 8-8-8z" fill="#f4f7fb"/>
  ${eyes('#8D5A3C', '#241810', 66)}
  ${brows('#1C140F', 54)}
  ${nose('#744830', 74)}
  ${smile(86)}
  <path d="M36 50c8-18 20-26 36-24 14 2 24 12 28 26-10-8-20-8-28-4-8 4-16 2-22-2-6 2-10 4-14 4z" fill="#1C140F"/>
  <path d="M70 28c8 6 12 14 12 22" fill="none" stroke="#4a3b34" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
  ${glasses('rect')}
`)

const boina = portrait('#F8E7C8', `
  <path d="M24 86C22 48 36 22 64 22c28 0 42 26 40 64-2 18-6 32-8 42h-14c2-14 2-26 0-38-2 16-6 28-8 40H62c1-16 2-28 0-42-2 14-4 26-6 42H42c-2-12-8-28-18-44z" fill="#F0C86A"/>
  <path d="M30 70c4 16 8 30 10 46" fill="none" stroke="#E0B04A" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <path d="M98 72c-4 16-8 28-10 44" fill="none" stroke="#E0B04A" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  ${body({ skin: '#F3C7A8', shadow: '#E2B090', shirt: '#E15B5B', collar: '#C4474A' })}
  ${eyes('#F3C7A8', '#5A3A28', 66)}
  ${brows('#C4923A', 54)}
  ${nose('#E2B090', 74)}
  ${smile(86)}
  <path d="M36 56c8-16 18-24 32-24 16 0 28 10 32 24-8-8-18-10-26-6-6 3-12 1-16-3-6 2-14 4-22 9z" fill="#F0C86A"/>
  <g transform="rotate(-16 72 38)">
    <ellipse cx="74" cy="36" rx="38" ry="16" fill="#5C4578"/>
    <ellipse cx="62" cy="40" rx="20" ry="9" fill="#6E5690"/>
  </g>
  <circle cx="104" cy="28" r="4.2" fill="#5C4578"/>
  <circle cx="24" cy="84" r="3.2" fill="#f0d056" stroke="#c4a23a" stroke-width=".7"/>
  <circle cx="104" cy="90" r="3.2" fill="#f0d056" stroke="#c4a23a" stroke-width=".7"/>
`)

const barba = portrait('#E4D8F6', `
  <path d="M32 64C34 32 46 16 66 16c22 0 36 16 34 46-10-14-22-18-36-14-12 4-22 10-32 16z" fill="#1A120E"/>
  ${body({ skin: '#4A2E22', shadow: '#3A241A', shirt: '#6D4A96', collar: '#583C7C' })}
  ${beard('#1A120E')}
  ${eyes('#4A2E22', '#1A120E', 66)}
  ${brows('#1A120E', 54)}
  ${nose('#3A241A', 74)}
  ${mustache('#1A120E')}
  ${smile(90)}
  <path d="M36 52c6-16 18-26 32-24 16 2 28 14 30 30-8-10-20-12-30-8-8 3-16 2-22-2-4 2-8 4-10 4z" fill="#1A120E"/>
  ${glasses('round')}
`)

export const AVATAR_SVGS = {
  cinta,
  bigote,
  gafas,
  gorra,
  rizos,
  lentes,
  boina,
  barba
}

export function avatarSvg(id, suffix) {
  const raw = AVATAR_SVGS[id] ?? AVATAR_SVGS.cinta
  return raw.replaceAll('__ID__', id).replaceAll('__N__', String(suffix))
}
