'use client';

import { RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { readStorage, writeStorage } from '@/lib/browser-storage';

export type PortraitPreference = 'auto' | 'portrait' | 'landscape';

export const PORTRAIT_PREFERENCE_STORAGE_KEY = 'icetv:play:portrait-preference';

/**
 * 宽高比低于该值按竖屏视频处理。
 * 9:16≈0.56、3:4≈0.75 判为竖屏；1:1 与 4:3（1.33）仍按横屏。
 */
export const PORTRAIT_ASPECT_THRESHOLD = 0.85;

export function isPortraitAspect(aspectRatio: number | null): boolean {
  return (
    typeof aspectRatio === 'number' &&
    Number.isFinite(aspectRatio) &&
    aspectRatio > 0 &&
    aspectRatio < PORTRAIT_ASPECT_THRESHOLD
  );
}

/** 偏好优先于视频实际比例：用户锁定后不再随画面比例跳动 */
export function resolvePortraitPlayback(
  preference: PortraitPreference,
  aspectRatio: number | null,
): boolean {
  if (preference === 'portrait') return true;
  if (preference === 'landscape') return false;
  return isPortraitAspect(aspectRatio);
}

function readStoredPreference(): PortraitPreference | null {
  if (typeof window === 'undefined') return null;
  const stored = readStorage(PORTRAIT_PREFERENCE_STORAGE_KEY);
  return stored === 'auto' || stored === 'portrait' || stored === 'landscape'
    ? stored
    : null;
}

/**
 * 读取播放器内 video 的宽高比。
 * Artplayer 会复用 video 元素换源，切集时靠 loadedmetadata 重新取一次。
 */
export function useVideoAspectRatio(
  artRef: RefObject<HTMLDivElement | null>,
): number | null {
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const root = artRef.current;
    if (!root) return;

    const read = () => {
      const video = videoRef.current;
      if (!video) return;
      const { videoWidth, videoHeight } = video;
      if (videoWidth > 0 && videoHeight > 0) {
        setAspectRatio(videoWidth / videoHeight);
      }
    };

    let detach: (() => void) | null = null;
    const attach = () => {
      const next = root.querySelector('video');
      if (!next || next === videoRef.current) return;
      detach?.();
      videoRef.current = next;
      next.addEventListener('loadedmetadata', read);
      next.addEventListener('resize', read);
      detach = () => {
        next.removeEventListener('loadedmetadata', read);
        next.removeEventListener('resize', read);
      };
      read();
    };

    attach();
    const observer = new MutationObserver(attach);
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      detach?.();
      videoRef.current = null;
    };
  }, [artRef]);

  return aspectRatio;
}

export interface PortraitPlaybackState {
  /** 当前是否应使用竖屏布局 */
  enabled: boolean;
  preference: PortraitPreference;
  aspectRatio: number | null;
  toggle: () => void;
  setPreference: (preference: PortraitPreference) => void;
}

/**
 * 竖屏短剧播放：默认跟随视频实际比例，用户手动切换后按偏好记住。
 * localStorage 在挂载后读取，首帧一律按横屏渲染，避免 SSR 与客户端不一致。
 */
export function usePortraitPlayback(
  artRef: RefObject<HTMLDivElement | null>,
): PortraitPlaybackState {
  const aspectRatio = useVideoAspectRatio(artRef);
  const [preference, setPreferenceState] = useState<PortraitPreference>('auto');

  useEffect(() => {
    const stored = readStoredPreference();
    if (stored) setPreferenceState(stored);
  }, []);

  const setPreference = useCallback((next: PortraitPreference) => {
    setPreferenceState(next);
    // 隐私模式下写入失败不影响本次会话
    writeStorage(PORTRAIT_PREFERENCE_STORAGE_KEY, next);
  }, []);

  const enabled = resolvePortraitPlayback(preference, aspectRatio);

  const toggle = useCallback(() => {
    setPreference(reflectCurrent(enabled));
  }, [enabled, setPreference]);

  return { enabled, preference, aspectRatio, toggle, setPreference };
}

/** 切换时把「当前效果」固定下来，避免 auto 档位来回跳 */
function reflectCurrent(enabled: boolean): PortraitPreference {
  return enabled ? 'landscape' : 'portrait';
}
