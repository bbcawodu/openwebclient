import type { ThemeTargetElementLike } from './types.ts';

/** Supported presentation layout form factors derived from `DeviceContext` capabilities. */
export type DeviceUiMode = 'desktop' | 'mobile' | 'tv';

/** Declarative target selector option surfaced in client app device-target switchers. */
export interface DeviceTargetOption {
  readonly id: string;
  readonly label: string;
}

/** Structural subset of `DeviceContext` needed to apply target-specific UI presentation. */
export interface DevicePresentationContextLike {
  readonly targetId: string;
  readonly label?: string;
  readonly clientClass?: string;
  readonly supportsPointer?: boolean;
  readonly supportsTouch?: boolean;
  readonly supportsGamepad?: boolean;
  readonly requiresVirtualKeyboard?: boolean;
  readonly safeAreaInsetPx?: number;
  readonly gamepadButtonLabels?: { readonly confirm: string; readonly back: string };
  readonly playbackProfile?: { readonly maxBitrateKbps?: number };
}

/** Applied presentation state returned by `applyDeviceTargetPresentation`. */
export interface DevicePresentationResult {
  readonly uiMode: DeviceUiMode;
  readonly safeAreaInsetPx: number;
  readonly requiresVirtualKeyboard: boolean;
  readonly summary: string;
}

/** Canonical list of interactive client device targets for live target switching. */
export const DEVICE_TARGET_OPTIONS: ReadonlyArray<DeviceTargetOption> = Object.freeze([
  { id: 'desktop-web', label: 'Desktop Browser' },
  { id: 'mobile-web', label: 'Mobile Browser' },
  { id: 'tizen', label: 'Smart TV (Tizen)' },
  { id: 'webos', label: 'Smart TV (webOS)' },
  { id: 'vidaa', label: 'Smart TV (VIDAA)' },
  { id: 'playstation', label: 'Console (PlayStation)' },
  { id: 'xbox', label: 'Console (Xbox)' },
]);

/** Resolves the UI layout mode (`desktop`, `mobile`, or `tv`) from declarative device capabilities. */
export function resolveDeviceUiMode(device: DevicePresentationContextLike): DeviceUiMode {
  if (device.clientClass === 'smart-tv' || device.clientClass === 'console') {
    return 'tv';
  }
  if (device.supportsTouch && !device.supportsPointer) {
    return 'mobile';
  }
  if (device.targetId === 'mobile-web') {
    return 'mobile';
  }
  return 'desktop';
}

/** Builds a concise, user-facing capability summary badge for the active device target. */
export function formatDeviceCapabilitySummary(device: DevicePresentationContextLike): string {
  const uiMode = resolveDeviceUiMode(device);
  const inset = Math.max(0, Number(device.safeAreaInsetPx) || 0);
  const parts: string[] = [device.label || device.targetId];

  if (uiMode === 'tv') {
    const pad = device.gamepadButtonLabels
      ? `Gamepad (${device.gamepadButtonLabels.confirm}/${device.gamepadButtonLabels.back})`
      : '10-Foot LRUD';
    parts.push(pad);
  } else if (uiMode === 'mobile') {
    parts.push('Mobile Frame (430px) · Touch');
  } else {
    parts.push('Widescreen · Pointer + Keyboard');
  }

  if (inset > 0) parts.push(`${inset}px overscan`);
  if (device.requiresVirtualKeyboard) parts.push('On-Screen KB');

  const kbps = device.playbackProfile?.maxBitrateKbps;
  if (typeof kbps === 'number' && kbps > 0) {
    parts.push(`Max ${Math.round(kbps / 1000)} Mbps`);
  }

  return parts.join(' · ');
}

/**
 * Applies responsive UI mode attributes (`data-ui-mode`, `data-device-target`, `data-client-class`)
 * and `--sbc-safe-area-inset` onto the target root element so switching device targets visibly updates layout.
 */
export function applyDeviceTargetPresentation(
  device: DevicePresentationContextLike,
  targetRoot?: ThemeTargetElementLike | null,
): DevicePresentationResult {
  const uiMode = resolveDeviceUiMode(device);
  const safeAreaInsetPx = Math.max(0, Number(device.safeAreaInsetPx) || 0);
  const requiresVirtualKeyboard = Boolean(device.requiresVirtualKeyboard);
  const summary = formatDeviceCapabilitySummary(device);

  const root =
    targetRoot !== undefined
      ? targetRoot
      : (typeof document !== 'undefined' ? document.documentElement : null);

  if (root) {
    root.setAttribute?.('data-ui-mode', uiMode);
    root.setAttribute?.('data-device-target', device.targetId);
    root.setAttribute?.('data-client-class', device.clientClass || 'browser');
    root.style?.setProperty?.('--sbc-safe-area-inset', `${safeAreaInsetPx}px`);
  }

  return Object.freeze({
    uiMode,
    safeAreaInsetPx,
    requiresVirtualKeyboard,
    summary,
  });
}
