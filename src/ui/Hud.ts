// 수조 위에 겹쳐 보이는 HTML 오버레이 (시각, 수질·이끼 게이지, 물갈이 버튼, 닦기 안내)
import type { Game } from '../game/Game';
import { BALANCE } from '../game/balance';
import { formatClock } from './formatClock';
import { gaugeLevel, type GaugeLevel } from './gaugeColor';

const BASE_FONT_PX = 16;
const RIPPLE_MS = 600;

interface Gauge {
  fill: HTMLDivElement;
  value: number;
  level: GaugeLevel | '';
}

export class Hud {
  private readonly root: HTMLDivElement;
  private readonly clockEl: HTMLDivElement;
  private readonly water: Gauge;
  private readonly algae: Gauge;
  private readonly button: HTMLButtonElement;
  private readonly hint: HTMLDivElement;
  private lastClock = '';
  private lastButton = '';
  private lastDisabled: boolean | null = null;
  private lastHint: boolean | null = null;
  private rippleTimer: number | undefined;

  constructor(stage: HTMLElement, game: Game) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.style.fontSize = `${BASE_FONT_PX}px`;

    const panel = document.createElement('div');
    panel.className = 'hud-panel';
    this.clockEl = document.createElement('div');
    this.clockEl.className = 'hud-clock';
    panel.appendChild(this.clockEl);
    this.water = this.addGauge(panel, '💧 수질');
    this.algae = this.addGauge(panel, '🌿 이끼');
    this.root.appendChild(panel);

    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'hud-water-btn';
    this.button.addEventListener('click', () => {
      if (game.changeWater()) this.ripple();
    });
    this.root.appendChild(this.button);

    this.hint = document.createElement('div');
    this.hint.className = 'hud-hint';
    const hand = document.createElement('span');
    hand.className = 'hud-hand';
    hand.textContent = '👆';
    const text = document.createElement('span');
    text.textContent = '유리를 문질러 닦아 주세요';
    this.hint.append(hand, text);
    this.root.appendChild(this.hint);

    stage.appendChild(this.root);
  }

  private addGauge(panel: HTMLElement, label: string): Gauge {
    const row = document.createElement('div');
    row.className = 'hud-gauge';
    const name = document.createElement('span');
    name.className = 'hud-gauge-label';
    name.textContent = label;
    const bar = document.createElement('div');
    bar.className = 'hud-bar';
    const fill = document.createElement('div');
    fill.className = 'hud-bar-fill';
    bar.appendChild(fill);
    row.append(name, bar);
    panel.appendChild(row);
    return { fill, value: -1, level: '' };
  }

  private setGauge(g: Gauge, value: number, goodness: number): void {
    const rounded = Math.round(value);
    if (rounded !== g.value) {
      g.value = rounded;
      g.fill.style.width = `${rounded}%`;
    }
    const level = gaugeLevel(Math.round(goodness));
    if (level !== g.level) {
      g.level = level;
      g.fill.className = `hud-bar-fill ${level}`;
    }
  }

  private ripple(): void {
    this.button.classList.remove('ripple');
    void this.button.offsetWidth; // 애니메이션 재시작
    this.button.classList.add('ripple');
    window.clearTimeout(this.rippleTimer);
    this.rippleTimer = window.setTimeout(() => this.button.classList.remove('ripple'), RIPPLE_MS);
  }

  update(game: Game): void {
    const { clock, tank } = game;
    const clockText = formatClock(clock.day, clock.hour, clock.isNight);
    if (clockText !== this.lastClock) {
      this.lastClock = clockText;
      this.clockEl.textContent = clockText;
    }

    this.setGauge(this.water, tank.waterQuality, tank.waterQuality);
    this.setGauge(this.algae, tank.algae, 100 - tank.algae);

    const left = game.waterChangesLeft;
    const label =
      left > 0 ? `💧 물갈이 ${left}/${BALANCE.water.waterChangesPerDay}` : '💧 내일 다시';
    if (label !== this.lastButton) {
      this.lastButton = label;
      this.button.textContent = label;
    }
    const disabled = left <= 0;
    if (disabled !== this.lastDisabled) {
      this.lastDisabled = disabled;
      this.button.disabled = disabled;
    }

    const hintVisible = game.algaeHintVisible;
    if (hintVisible !== this.lastHint) {
      this.lastHint = hintVisible;
      this.hint.classList.toggle('show', hintVisible);
    }
  }

  resize(scale: number): void {
    this.root.style.fontSize = `${BASE_FONT_PX * scale}px`;
  }
}
