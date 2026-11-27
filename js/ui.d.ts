/**
 * Butter Soft 组件库类型声明（JSDoc 运行时由 ui.js 提供，本文件仅用于编辑器/类型检查）。
 * 本工程为原生 JS，不编译 TS；此声明作为组件 API 契约保留。
 */

export type ComponentState = 'default' | 'hover' | 'pressed' | 'disabled' | 'loading';
export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export type ButtonSize = '' | 'sm' | 'lg';

export interface ButtonOptions {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  state?: ComponentState;
  block?: boolean;
  icon?: string;
  attrs?: string;
}
export function button(options?: ButtonOptions): string;

export interface CardOptions {
  label?: string;
  value?: string | number;
  unit?: string;
  delta?: string;
  deltaUp?: boolean;
  size?: '' | 'lg';
  interactive?: boolean;
  state?: ComponentState;
  attrs?: string;
}
export function card(options?: CardOptions): string;

export interface ListItemOptions {
  icon?: string;
  title?: string;
  desc?: string;
  value?: string | number;
  clickable?: boolean;
  state?: ComponentState;
  attrs?: string;
}
export function listItem(options?: ListItemOptions): string;
export function list(items: string[], options?: { grouped?: boolean; attrs?: string }): string;

export interface ChipOptions {
  label?: string;
  active?: boolean;
  state?: ComponentState;
  attrs?: string;
}
export function chip(options?: ChipOptions): string;

export interface InputRowOptions {
  label?: string;
  name?: string;
  value?: string;
  placeholder?: string;
  state?: ComponentState;
  type?: string;
}
export function inputRow(options?: InputRowOptions): string;

export interface EmptyStateOptions {
  text?: string;
  hint?: string;
  action?: string;
  state?: ComponentState;
  art?: string | null;
}
export function emptyDoodle(): string;
export function emptyState(options?: EmptyStateOptions): string;

export interface NavItem {
  id: string;
  label: string;
  icon: string;
}
export interface BottomNavOptions {
  items?: NavItem[];
  activeId?: string;
  state?: ComponentState;
}
export function bottomNav(options?: BottomNavOptions): string;

export interface DialogOptions {
  title?: string;
  body?: string;
  actions?: string;
  state?: ComponentState;
  enter?: boolean;
}
export function dialog(options?: DialogOptions): string;
