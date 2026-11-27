// Soft Glass 组件库类型声明（原生 JS 不编译，仅作为类型契约保留）。

export type ComponentState = 'default' | 'hover' | 'pressed' | 'disabled' | 'loading';
export type IconName = 'bell' | 'settings' | 'user' | 'home' | 'chart' | 'plus' | 'attach' | 'image' | 'mic' | 'send';
export type ChipTone = 'mint' | 'rose' | 'sun';
export type BarTone = 'mint' | 'alt' | 'warn';

export interface BaseOptions {
  state?: ComponentState;
  attrs?: string;
}

export interface StatusChipOptions extends BaseOptions {
  label?: string;
  tone?: ChipTone;
}

export interface BigNumberOptions extends BaseOptions {
  value?: string;
  pct?: string;
  unit?: string;
  trend?: string;
}

export interface MiniChartBar {
  value: number;   // 0-100
  cap?: string;
  tone?: BarTone;
  mark?: boolean;
}

export interface MiniChartOptions extends BaseOptions {
  bars?: MiniChartBar[];
}

export interface HeroCardOptions extends BaseOptions {
  logo?: string;
  title?: string;
  sub?: string;
  icons?: IconName[];
  glass?: boolean;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export interface ChatBubbleOptions extends BaseOptions {
  role?: 'user' | 'ai';
  text?: string;
}

export interface ChatComposerOptions extends BaseOptions {
  placeholder?: string;
}

export interface ChatOptions extends BaseOptions {
  messages?: ChatMessage[];
  placeholder?: string;
}

export interface IconButtonOptions extends BaseOptions {
  name?: IconName;
  label?: string;
}

export interface NavItem {
  id: string;
  label?: string;
  icon?: IconName;
}

export interface GlassNavOptions extends BaseOptions {
  items?: NavItem[];
  activeId?: string;
}

export function icon(name: IconName): string;
export function statusChip(options?: StatusChipOptions): string;
export function bigNumber(options?: BigNumberOptions): string;
export function miniChart(options?: MiniChartOptions): string;
export function heroCard(options?: HeroCardOptions): string;
export function chatBubble(options?: ChatBubbleOptions): string;
export function chatComposer(options?: ChatComposerOptions): string;
export function chat(options?: ChatOptions): string;
export function iconButton(options?: IconButtonOptions): string;
export function glassNav(options?: GlassNavOptions): string;
