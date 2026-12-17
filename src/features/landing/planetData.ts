import * as THREE from 'three';

export interface CelestialBody {
  id: string;
  order: string;
  name: string;
  category: string;
  distance: string;
  diameter: string;
  fact: string;
  radius: number;
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  tilt: number;
  accentColor: string;
  atmosphereColor: string;
  hasRings?: boolean;
  ringColor?: string;
  isSun?: boolean;
  hasMoon?: boolean;
}

export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    id: 'sun',
    order: '01 / 09',
    name: 'Güneş',
    category: 'Sarı Cüce Yıldız',
    distance: 'Sistem Merkezi',
    diameter: '1.392.700 km',
    fact: 'Güneş Sistemindeki toplam kütlenin %99,86’sını oluşturur; çekirdeğindeki füzyon Dünya’daki yaşamın enerji kaynağıdır.',
    radius: 1.45,
    orbitRadius: 0,
    orbitSpeed: 0,
    rotationSpeed: 0.12,
    tilt: 0.12,
    accentColor: '#f59e0b',
    atmosphereColor: '#fb923c',
    isSun: true,
  },
  {
    id: 'mercury',
    order: '02 / 09',
    name: 'Merkür',
    category: 'Karasal Gezegen',
    distance: '57,9 milyon km',
    diameter: '4.879 km',
    fact: 'Güneş’e en yakın ve en küçük gezegendir; bir yılı yalnızca 88 Dünya günü sürer.',
    radius: 0.48,
    orbitRadius: 3.2,
    orbitSpeed: 0.36,
    rotationSpeed: 0.25,
    tilt: 0.03,
    accentColor: '#94a3b8',
    atmosphereColor: '#94a3b8',
  },
  {
    id: 'venus',
    order: '03 / 09',
    name: 'Venüs',
    category: 'Karasal Gezegen',
    distance: '108,2 milyon km',
    diameter: '12.104 km',
    fact: 'Yoğun karbondioksit atmosferi nedeniyle Güneş Sisteminin en sıcak gezegenidir (yaklaşık 465 °C) ve ters yönde döner.',
    radius: 0.65,
    orbitRadius: 4.6,
    orbitSpeed: 0.26,
    rotationSpeed: -0.14,
    tilt: 0.05,
    accentColor: '#fbbf24',
    atmosphereColor: '#fcd34d',
  },
  {
    id: 'earth',
    order: '04 / 09',
    name: 'Dünya',
    category: 'Yaşam Barındıran Gezegen',
    distance: '149,6 milyon km',
    diameter: '12.742 km',
    fact: 'Yüzeyinde sıvı su ve yaşam barındırdığı bilinen tek gök cismidir; Ay ile birlikte dengeli bir eksen eğikliğine sahiptir.',
    radius: 0.72,
    orbitRadius: 6.2,
    orbitSpeed: 0.2,
    rotationSpeed: 0.4,
    tilt: 0.41,
    accentColor: '#38bdf8',
    atmosphereColor: '#60a5fa',
    hasMoon: true,
  },
  {
    id: 'mars',
    order: '05 / 09',
    name: 'Mars',
    category: 'Kızıl Gezegen',
    distance: '227,9 milyon km',
    diameter: '6.779 km',
    fact: 'Yüzeyindeki demir oksit nedeniyle kızıl görünür; Güneş Sisteminin en yüksek dağı Olympus Mons (21,9 km) buradadır.',
    radius: 0.56,
    orbitRadius: 7.9,
    orbitSpeed: 0.16,
    rotationSpeed: 0.38,
    tilt: 0.44,
    accentColor: '#fb7185',
    atmosphereColor: '#f97316',
  },
  {
    id: 'jupiter',
    order: '06 / 09',
    name: 'Jüpiter',
    category: 'Gaz Devi',
    distance: '778,5 milyon km',
    diameter: '139.820 km',
    fact: 'Güneş Sisteminin en büyük gezegenidir; Büyük Kırmızı Leke adı verilen dev fırtınası Dünya’dan büyüktür.',
    radius: 1.18,
    orbitRadius: 10.4,
    orbitSpeed: 0.1,
    rotationSpeed: 0.62,
    tilt: 0.05,
    accentColor: '#fdba74',
    atmosphereColor: '#fb923c',
  },
  {
    id: 'saturn',
    order: '07 / 09',
    name: 'Satürn',
    category: 'Halkalı Gaz Devi',
    distance: '1,43 milyar km',
    diameter: '116.460 km',
    fact: 'Buz ve kaya parçalarından oluşan görkemli halka sistemiyle tanınır; ortalama yoğunluğu sudan bile düşüktür.',
    radius: 0.96,
    orbitRadius: 13.4,
    orbitSpeed: 0.075,
    rotationSpeed: 0.55,
    tilt: 0.47,
    accentColor: '#fde68a',
    atmosphereColor: '#fcd34d',
    hasRings: true,
    ringColor: '#e7c98f',
  },
  {
    id: 'uranus',
    order: '08 / 09',
    name: 'Uranüs',
    category: 'Buz Devi',
    distance: '2,87 milyar km',
    diameter: '50.724 km',
    fact: 'Eksen eğikliği yaklaşık 98° olduğu için yörüngesinde adeta yan yatmış bir varil gibi yuvarlanarak döner.',
    radius: 0.78,
    orbitRadius: 16.2,
    orbitSpeed: 0.05,
    rotationSpeed: -0.45,
    tilt: 1.7,
    accentColor: '#5eead4',
    atmosphereColor: '#2dd4bf',
    hasRings: true,
    ringColor: '#99f6e4',
  },
  {
    id: 'neptune',
    order: '09 / 09',
    name: 'Neptün',
    category: 'Buz Devi',
    distance: '4,5 milyar km',
    diameter: '49.244 km',
    fact: 'Saatte 2.100 km’ye ulaşan rüzgârlarıyla Güneş Sisteminin en şiddetli fırtınalarına ev sahiği yapar.',
    radius: 0.76,
    orbitRadius: 18.8,
    orbitSpeed: 0.038,
    rotationSpeed: 0.48,
    tilt: 0.49,
    accentColor: '#818cf8',
    atmosphereColor: '#6366f1',
  },
];

function hash2D(ix: number, iy: number, seed: number): number {
  let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, periodX: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const a = hash2D(x0, yi, seed);
  const b = hash2D(x1, yi, seed);
  const c = hash2D(x0, yi + 1, seed);
  const d = hash2D(x1, yi + 1, seed);

  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(u * freq, v * freq * 0.65, freq, seed + i * 31);
    freq *= 2;
    amp *= 0.5;
  }
  return val;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)];
}

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  cloudsMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

export function createPlanetTextureSet(id: string): PlanetTextureSet {
  const width = 512;
  const height = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorData = colorCtx.createImageData(width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpData = bumpCtx.createImageData(width, height);

  const seed = id.split('').reduce((acc, ch) => acc * 37 + ch.charCodeAt(0), 17);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 poles
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;
      const n = fbm(u, v, 6, 5, seed);
      const detail = fbm(u, v, 14, 3, seed + 101);
      let rgb: [number, number, number] = [128, 128, 128];
      let bump = n;

      if (id === 'sun') {
        const plasma = fbm(u, v, 8, 5, seed) * 0.65 + detail * 0.35;
        rgb = lerpRgb([234, 88, 12], [254, 240, 138], Math.min(1, plasma * 1.35));
        bump = plasma;
      } else if (id === 'mercury') {
        const craters = Math.abs(detail - 0.5) * 2;
        rgb = lerpRgb([87, 83, 78], [180, 174, 168], n * 0.7 + craters * 0.3);
        bump = n * 0.55 + craters * 0.45;
      } else if (id === 'venus') {
        const swirl = fbm(u + n * 0.25, v, 5, 4, seed);
        const band = 0.5 + 0.5 * Math.sin((v * 8 + swirl * 2.2) * Math.PI);
        rgb = lerpRgb([180, 108, 28], [253, 230, 175], band * 0.65 + swirl * 0.35);
        bump = band * 0.4;
      } else if (id === 'earth') {
        const continent = n * 0.78 + detail * 0.22;
        if (lat > 0.86 + (n - 0.5) * 0.12) {
          rgb = [241, 245, 249]; // polar ice
          bump = 0.75;
        } else if (continent > 0.53) {
          const elev = (continent - 0.53) / 0.47;
          rgb =
            elev < 0.45
              ? lerpRgb([22, 101, 52], [34, 139, 64], elev / 0.45)
              : lerpRgb([133, 94, 42], [203, 213, 225], (elev - 0.45) / 0.55);
          bump = 0.55 + elev * 0.45;
        } else {
          const depth = continent / 0.53;
          rgb = lerpRgb([7, 37, 94], [14, 116, 178], depth);
          bump = 0.15;
        }
      } else if (id === 'mars') {
        if (lat > 0.88 + (n - 0.5) * 0.08) {
          rgb = [248, 250, 252];
          bump = 0.7;
        } else {
          const terrain = n * 0.72 + detail * 0.28;
          rgb = lerpRgb([112, 42, 22], [234, 114, 58], terrain);
          bump = terrain;
        }
      } else if (id === 'jupiter') {
        const turb = fbm(u + n * 0.18, v, 7, 4, seed);
        const band = Math.sin((v * 14 + turb * 1.4) * Math.PI);
        const t = band * 0.5 + 0.5;
        rgb = lerpRgb([154, 91, 50], [243, 224, 198], t);
        // Great Red Spot
        const dx = (u - 0.62) * 3.8;
        const dy = (v - 0.62) * 7.5;
        const spotDist = Math.hypot(dx, dy);
        if (spotDist < 0.45) {
          const s = 1 - spotDist / 0.45;
          rgb = lerpRgb(rgb, [194, 65, 22], s * 0.85);
        }
        bump = t * 0.35;
      } else if (id === 'saturn') {
        const band = Math.sin((v * 16 + n * 0.9) * Math.PI) * 0.5 + 0.5;
        rgb = lerpRgb([184, 142, 82], [250, 236, 198], band * 0.75 + detail * 0.25);
        bump = band * 0.25;
      } else if (id === 'uranus') {
        const band = Math.sin((v * 8 + n * 0.5) * Math.PI) * 0.5 + 0.5;
        rgb = lerpRgb([20, 144, 148], [165, 243, 252], band * 0.6 + n * 0.4);
        bump = band * 0.2;
      } else {
        // neptune
        const streak = fbm(u * 1.6 + n * 0.2, v, 8, 4, seed);
        const band = Math.sin((v * 10 + streak * 1.2) * Math.PI) * 0.5 + 0.5;
        rgb = lerpRgb([23, 37, 118], [56, 189, 248], band * 0.65 + streak * 0.35);
        bump = band * 0.3;
      }

      colorData.data[idx] = Math.round(rgb[0]);
      colorData.data[idx + 1] = Math.round(rgb[1]);
      colorData.data[idx + 2] = Math.round(rgb[2]);
      colorData.data[idx + 3] = 255;

      const bVal = Math.round(Math.max(0, Math.min(1, bump)) * 255);
      bumpData.data[idx] = bVal;
      bumpData.data[idx + 1] = bVal;
      bumpData.data[idx + 2] = bVal;
      bumpData.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorData, 0, 0);
  bumpCtx.putImageData(bumpData, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.needsUpdate = true;

  let cloudsMap: THREE.CanvasTexture | undefined;
  if (id === 'earth') {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = width;
    cCanvas.height = height;
    const cCtx = cCanvas.getContext('2d')!;
    const cData = cCtx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const idx = (y * width + x) * 4;
        const cloud = fbm(u, v, 8, 5, seed + 555);
        const alpha = cloud > 0.52 ? Math.min(220, ((cloud - 0.52) / 0.48) * 260) : 0;
        cData.data[idx] = 255;
        cData.data[idx + 1] = 255;
        cData.data[idx + 2] = 255;
        cData.data[idx + 3] = Math.round(alpha);
      }
    }
    cCtx.putImageData(cData, 0, 0);
    cloudsMap = new THREE.CanvasTexture(cCanvas);
    cloudsMap.wrapS = THREE.RepeatWrapping;
    cloudsMap.needsUpdate = true;
  }

  let ringMap: THREE.CanvasTexture | undefined;
  if (id === 'saturn' || id === 'uranus') {
    const rCanvas = document.createElement('canvas');
    rCanvas.width = 512;
    rCanvas.height = 32;
    const rCtx = rCanvas.getContext('2d')!;
    const rData = rCtx.createImageData(512, 32);
    for (let x = 0; x < 512; x++) {
      const t = x / 511; // inner -> outer
      let alpha = Math.sin(t * Math.PI) * 0.85;
      // Fine ringlet bands
      alpha *= 0.65 + 0.35 * Math.sin(t * 95);
      // Cassini division gap for Saturn
      if (id === 'saturn' && t > 0.62 && t < 0.69) {
        alpha *= 0.08;
      }
      if (id === 'uranus') {
        alpha *= 0.45;
      }
      const baseColor = id === 'saturn' ? [236, 212, 166] : [153, 246, 228];
      const shade = 0.82 + 0.18 * Math.sin(t * 42);
      for (let y = 0; y < 32; y++) {
        const idx = (y * 512 + x) * 4;
        rData.data[idx] = Math.round(baseColor[0] * shade);
        rData.data[idx + 1] = Math.round(baseColor[1] * shade);
        rData.data[idx + 2] = Math.round(baseColor[2] * shade);
        rData.data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    }
    rCtx.putImageData(rData, 0, 0);
    ringMap = new THREE.CanvasTexture(rCanvas);
    ringMap.colorSpace = THREE.SRGBColorSpace;
    ringMap.needsUpdate = true;
  }

  return { map, bumpMap, cloudsMap, ringMap };
}
