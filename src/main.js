import './style.css'
import javascriptLogo from './assets/javascript.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import { setupCounter } from './counter.js'

document.querySelector('#app').innerHTML = `
<section id="center">
  <div class="hero">
    <img src="${heroImg}" class="base" width="170" height="179">
    <img src="${javascriptLogo}" class="framework" alt="JavaScript logo"/>
    <img src=${viteLogo} class="vite" alt="Vite logo" />
  </div>
  <div>
    <h1>Get started</h1>
    <p>Edit <code>src/main.js</code> and save to test <code>HMR</code></p>
  </div>
  <button id="counter" type="button" class="counter"></button>
</section>

<div class="ticks"></div>

<section id="next-steps">
  <div id="docs">
    <svg class="icon" role="presentation" aria-hidden="true"><use href="/icons.svg#documentation-icon"></use></svg>
    <h2>Documentation</h2>
    <p>Your questions, answered</p>
    <ul>
      <li>
        <a href="https://vite.dev/" target="_blank">
          <img class="logo" src=${viteLogo} alt="" />
          Explore Vite
        </a>
      </li>
      <li>
        <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript" target="_blank">
          <img class="button-icon" src="${javascriptLogo}" alt="">
          Learn more
        </a>
      </li>
    </ul>
  </div>
  <div id="social">
    <svg class="icon" role="presentation" aria-hidden="true"><use href="/icons.svg#social-icon"></use></svg>
    <h2>Connect with us</h2>
    <p>Join the Vite community</p>
    <ul>
      <li><a href="https://github.com/vitejs/vite" target="_blank"><svg class="button-icon" role="presentation" aria-hidden="true"><use href="/icons.svg#github-icon"></use></svg>GitHub</a></li>
      <li><a href="https://chat.vite.dev/" target="_blank"><svg class="button-icon" role="presentation" aria-hidden="true"><use href="/icons.svg#discord-icon"></use></svg>Discord</a></li>
      <li><a href="https://x.com/vite_js" target="_blank"><svg class="button-icon" role="presentation" aria-hidden="true"><use href="/icons.svg#x-icon"></use></svg>X.com</a></li>
      <li><a href="https://bsky.app/profile/vite.dev" target="_blank"><svg class="button-icon" role="presentation" aria-hidden="true"><use href="/icons.svg#bluesky-icon"></use></svg>Bluesky</a></li>
    </ul>
  </div>
</section>

<div class="ticks"></div>
<section id="spacer"></section>
`

setupCounter(document.querySelector('#counter'))

import { Application, Sprite, Assets, Graphics, BlurFilter, Text } from 'pixi.js';

const app = new Application();

await app.init({
  resizeTo: window,
  background: '#000000',
});

document.body.appendChild(app.canvas);

const texture = await Assets.load('/painting.jpg');

//
// 1. ФОН
//
const bg = new Sprite(texture);

const scaleX = app.screen.width / texture.width;
const scaleY = app.screen.height / texture.height;
const bgScale = Math.max(scaleX, scaleY);

bg.scale.set(bgScale);
bg.x = (app.screen.width - texture.width * bgScale) / 2;
bg.y = (app.screen.height - texture.height * bgScale) / 2;
bg.filters = [new BlurFilter({ strength: 20 })];
bg.alpha = 0.6;

app.stage.addChild(bg);

//
// 2. ОСНОВНАЯ КАРТИНА
//
const painting = new Sprite(texture);

const baseScale = Math.min(scaleX, scaleY);
painting.scale.set(baseScale);
painting.x = (app.screen.width - texture.width * baseScale) / 2;
painting.y = (app.screen.height - texture.height * baseScale) / 2;

app.stage.addChild(painting);

const paintingWidth = texture.width * baseScale;
const paintingHeight = texture.height * baseScale;

//
// 2.1 РАМКА (PNG)
//
const frameTexture = await Assets.load('/frame.png');
const frameSprite = new Sprite(frameTexture);

const framePadding = 40;

frameSprite.x = painting.x - framePadding;
frameSprite.y = painting.y - framePadding;
frameSprite.width = paintingWidth + framePadding * 2;
frameSprite.height = paintingHeight + framePadding * 2;

app.stage.addChild(frameSprite);

//
// 3. ЛУПА С ПЛАВНЫМ ЗУМОМ
//
const zoom = new Sprite(texture);
zoom.scale.set(baseScale);
zoom.x = painting.x;
zoom.y = painting.y;
zoom.visible = false;

app.stage.addChild(zoom);

const mask = new Graphics();
app.stage.addChild(mask);
zoom.mask = mask;

const lens = new Graphics();
app.stage.addChild(lens);

const lensRadius = 60;
const maxZoomMultiplier = 2.0;
const zoomSpeed = 0.12;

let mouseX = app.screen.width / 2;
let mouseY = app.screen.height / 2;

let isZoomActive = false;
let currentZoomMultiplier = 1.0;
let targetZoomMultiplier = 1.0;

function drawLens() {
  lens.clear();

  if (!appStarted) return;

  lens.circle(mouseX, mouseY, lensRadius);
  lens.stroke({ width: 4, color: 0xffffff });
}

//
// 4. ТЕКСТ-ПОДСКАЗКА
//
const hint = new Text({
  text: 'Нажмите ПРОБЕЛ для запуска',
  style: {
    fill: '#ffffff',
    fontSize: 28,
  },
});

hint.anchor.set(0.5);
hint.x = app.screen.width / 2;
hint.y = app.screen.height / 2;
app.stage.addChild(hint);

let hintFading = false;

//
// 4.1 ПОРЯДОК СЛОЁВ
//
app.stage.setChildIndex(bg, 0);
app.stage.setChildIndex(painting, 1);
app.stage.setChildIndex(frameSprite, 2);
app.stage.setChildIndex(zoom, 3);
app.stage.setChildIndex(mask, 4);
app.stage.setChildIndex(lens, 5);
app.stage.setChildIndex(hint, 6);

//
// 5. WEB AUDIO API
//
let audioContext = null;
let audioStarted = false;
let appStarted = false;

async function loadAudioBuffer(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Не удалось загрузить аудио: ${url}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return await audioContext.decodeAudioData(arrayBuffer);
}

function createLoop(buffer) {
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const gainNode = audioContext.createGain();
  gainNode.gain.value = 0;

  const panner = audioContext.createStereoPanner();
  panner.pan.value = 0;

  source.connect(gainNode);
  gainNode.connect(panner);
  panner.connect(audioContext.destination);

  source.start(0);

  return {
    source,
    gainNode,
    panner,
  };
}

let wind = null;
let leaves = null;
let church = null;
let horse = null;
let boy_cry = null;
let chiken = null;

async function initAudio() {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();

  const [
    windBuffer,
    leavesBuffer,
    churchBuffer,
    horseBuffer,
    boy_cryBuffer,
    chikenBuffer,
  ] = await Promise.all([
    loadAudioBuffer('/sounds/wind.wav'),
    loadAudioBuffer('/sounds/leaves.wav'),
    loadAudioBuffer('/sounds/church.wav'),
    loadAudioBuffer('/sounds/horse.wav'),
    loadAudioBuffer('/sounds/boy_cry.wav'),
    loadAudioBuffer('/sounds/chiken.wav'),
  ]);

  wind = createLoop(windBuffer);
  leaves = createLoop(leavesBuffer);
  church = createLoop(churchBuffer);
  horse = createLoop(horseBuffer);
  boy_cry = createLoop(boy_cryBuffer);
  chiken = createLoop(chikenBuffer);
}

//
// 6. УТИЛИТЫ
//
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distanceToRect(px, py, rect) {
  const dx = Math.max(rect.x - px, 0, px - (rect.x + rect.width));
  const dy = Math.max(rect.y - py, 0, py - (rect.y + rect.height));
  return Math.sqrt(dx * dx + dy * dy);
}

//
// 7. ЗОНЫ
//
const zoneTemplates = [
  {
    name: 'sky',
    relX: 0.00,
    relY: 0.00,
    relWidth: 1.00,
    relHeight: 0.40,
    audioName: 'wind',
    baseVolume: 0.45,
    pan: 0.0,
  },
  {
    name: 'leaves',
    relX: 0.00,
    relY: 0.40,
    relWidth: 0.30,
    relHeight: 0.35,
    audioName: 'leaves',
    baseVolume: 0.4,
    pan: -0.5,
  },
  {
    name: 'church',
    relX: 0.45,
    relY: 0.20,
    relWidth: 0.35,
    relHeight: 0.30,
    audioName: 'church',
    baseVolume: 0.9,
    pan: 0.2,
  },
  {
    name: 'horse',
    relX: 0.80,
    relY: 0.50,
    relWidth: 0.20,
    relHeight: 0.30,
    audioName: 'horse',
    baseVolume: 0.5,
    pan: 0.5,
  },
  {
    name: 'boy_cry',
    relX: 0.7,
    relY: 0.8,
    relWidth: 0.10,
    relHeight: 0.10,
    audioName: 'boy_cry',
    baseVolume: 0.7,
    pan: 0.3,
  },
  {
    name: 'chiken',
    relX: 0.53,
    relY: 0.63,
    relWidth: 0.20,
    relHeight: 0.15,
    audioName: 'chiken',
    baseVolume: 0.3,
    pan: 0.1,
  },
];

function getAudioObjectByName(name) {
  if (name === 'wind') return wind;
  if (name === 'leaves') return leaves;
  if (name === 'church') return church;
  if (name === 'horse') return horse;
  if (name === 'boy_cry') return boy_cry;
  if (name === 'chiken') return chiken;
  return null;
}

let zones = [];

function buildZones() {
  zones = zoneTemplates.map((zone) => ({
    ...zone,
    x: painting.x + zone.relX * paintingWidth,
    y: painting.y + zone.relY * paintingHeight,
    width: zone.relWidth * paintingWidth,
    height: zone.relHeight * paintingHeight,
    audio: getAudioObjectByName(zone.audioName),

    // для фейда старта начинаем с нуля
    currentVolume: 0,
    targetVolume: zone.baseVolume ?? 0.25,

    pan: zone.pan ?? 0,
    currentPan: zone.pan ?? 0,
    targetPan: zone.pan ?? 0,
  }));
}

//
// 8. ОТЛАДОЧНАЯ ВИЗУАЛИЗАЦИЯ
//
const zoneDebug = new Graphics();
app.stage.addChild(zoneDebug);

let showZoneDebug = true;

function drawZones() {
  zoneDebug.clear();

  if (!showZoneDebug) return;

  for (const zone of zones) {
    zoneDebug.rect(zone.x, zone.y, zone.width, zone.height);
    zoneDebug.stroke({ width: 2, color: 0xffffff, alpha: 0.45 });
    zoneDebug.fill({ color: 0xffffff, alpha: 0.06 });
  }
}

//
// 9. СТАРТ АУДИО
//
async function startAudioOnce() {
  if (audioStarted) return;

  try {
    await initAudio();
    audioStarted = true;

    buildZones();

    for (const zone of zones) {
      if (!zone.audio) continue;

      zone.audio.gainNode.gain.value = 0;
      zone.audio.panner.pan.value = zone.pan ?? 0;
    }

    drawZones();
    app.stage.setChildIndex(zoneDebug, 5);
  } catch (error) {
    console.error('Не удалось включить аудио:', error);
    hint.text = 'Ошибка загрузки звука';
    hint.visible = true;
  }
}

//
// 10. ЛОГИКА ГРОМКОСТИ И ПАНОРАМЫ
//
function updateAudioTargets() {
  if (!audioStarted) return;

  const fadeDistance = 180;
  const quietVolume = 0.05;

  if (!isZoomActive) {
    for (const zone of zones) {
      zone.targetVolume = zone.baseVolume ?? 0.25;
      zone.targetPan = zone.pan ?? 0;
    }
    return;
  }

  for (const zone of zones) {
    const distance = distanceToRect(mouseX, mouseY, zone);

    let focusAmount = 1 - distance / fadeDistance;
    focusAmount = clamp(focusAmount, 0, 1);

    zone.targetVolume = quietVolume + (1.0 - quietVolume) * focusAmount;

    const originalPan = zone.pan ?? 0;
    zone.targetPan = originalPan * (1 - focusAmount);
  }
}

function applyAudioState() {
  if (!audioStarted) return;

  for (const zone of zones) {
    // плавный вход/выход громкости
    zone.currentVolume += (zone.targetVolume - zone.currentVolume) * 0.03;

    // панорама чуть быстрее
    zone.currentPan += (zone.targetPan - zone.currentPan) * 0.08;

    if (zone.audio) {
      zone.audio.gainNode.gain.value = zone.currentVolume;
      zone.audio.panner.pan.value = zone.currentPan;
    }
  }
}

//
// 11. СОБЫТИЯ МЫШИ
//
app.stage.eventMode = 'static';
app.stage.hitArea = app.screen;

app.stage.on('pointermove', (event) => {
  if (!appStarted) return;

  mouseX = event.global.x;
  mouseY = event.global.y;

  drawLens();
  updateAudioTargets();
});

app.stage.on('pointerdown', (event) => {
  if (!appStarted) return;

  if (event.button === 0) {
    isZoomActive = true;
    targetZoomMultiplier = maxZoomMultiplier;
    updateAudioTargets();
  }
});

app.stage.on('pointerup', (event) => {
  if (!appStarted) return;

  if (event.button === 0) {
    isZoomActive = false;
    targetZoomMultiplier = 1.0;
    updateAudioTargets();
  }
});

app.stage.on('pointerupoutside', () => {
  if (!appStarted) return;

  isZoomActive = false;
  targetZoomMultiplier = 1.0;
  updateAudioTargets();
});

//
// 11.1 ЗАПУСК ПО ПРОБЕЛУ
//
window.addEventListener('keydown', async (event) => {
  if (event.code !== 'Space') return;

  event.preventDefault();

  if (appStarted) return;

  appStarted = true;

  await startAudioOnce();

  hintFading = true;
  drawLens();
  updateAudioTargets();
});

//
// 12. АНИМАЦИЯ
//
app.ticker.add(() => {
  // плавное исчезновение подсказки
  if (hintFading && hint.alpha > 0) {
    hint.alpha -= 0.02;

    if (hint.alpha <= 0) {
      hint.alpha = 0;
      hint.visible = false;
      hintFading = false;
    }
  }

  if (!appStarted) return;

  currentZoomMultiplier += (targetZoomMultiplier - currentZoomMultiplier) * zoomSpeed;

  const isNearlyBase = Math.abs(currentZoomMultiplier - 1.0) < 0.01;

  if (isNearlyBase && !isZoomActive) {
    zoom.visible = false;
    mask.clear();
  } else {
    zoom.visible = true;

    const currentScale = baseScale * currentZoomMultiplier;
    zoom.scale.set(currentScale);

    mask.clear();
    mask.circle(mouseX, mouseY, lensRadius);
    mask.fill(0xffffff);

    zoom.x = painting.x - (mouseX - painting.x) * (currentZoomMultiplier - 1);
    zoom.y = painting.y - (mouseY - painting.y) * (currentZoomMultiplier - 1);
  }

  drawLens();
  updateAudioTargets();
  applyAudioState();
});