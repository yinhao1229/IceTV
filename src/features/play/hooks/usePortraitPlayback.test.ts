import { act, renderHook } from '@testing-library/react';

import {
  PORTRAIT_PREFERENCE_STORAGE_KEY,
  isPortraitAspect,
  resolvePortraitPlayback,
  usePortraitPlayback,
} from '@/features/play/hooks/usePortraitPlayback';

function createArtRoot(options?: { width?: number; height?: number }) {
  const root = document.createElement('div');
  const video = document.createElement('video');
  if (options) {
    Object.defineProperty(video, 'videoWidth', {
      value: options.width,
      configurable: true,
    });
    Object.defineProperty(video, 'videoHeight', {
      value: options.height,
      configurable: true,
    });
  }
  root.appendChild(video);
  return { ref: { current: root }, video };
}

describe('isPortraitAspect', () => {
  it.each([
    [9 / 16, true],
    [3 / 4, true],
    [0.84, true],
    [0.85, false],
    [1, false],
    [4 / 3, false],
    [16 / 9, false],
  ])('宽高比 %s 判定为竖屏 = %s', (ratio, expected) => {
    expect(isPortraitAspect(ratio)).toBe(expected);
  });

  it('没有取到尺寸时按横屏处理', () => {
    expect(isPortraitAspect(null)).toBe(false);
    expect(isPortraitAspect(0)).toBe(false);
    expect(isPortraitAspect(Number.NaN)).toBe(false);
  });
});

describe('resolvePortraitPlayback', () => {
  it('auto 跟随视频比例', () => {
    expect(resolvePortraitPlayback('auto', 9 / 16)).toBe(true);
    expect(resolvePortraitPlayback('auto', 16 / 9)).toBe(false);
    expect(resolvePortraitPlayback('auto', null)).toBe(false);
  });

  it('手动偏好覆盖视频比例', () => {
    expect(resolvePortraitPlayback('portrait', 16 / 9)).toBe(true);
    expect(resolvePortraitPlayback('landscape', 9 / 16)).toBe(false);
  });
});

describe('usePortraitPlayback', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('竖屏视频自动进入竖屏布局', () => {
    const { ref } = createArtRoot({ width: 1080, height: 1920 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    expect(result.current.preference).toBe('auto');
    expect(result.current.enabled).toBe(true);
  });

  it('横屏视频保持横屏布局', () => {
    const { ref } = createArtRoot({ width: 1920, height: 1080 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    expect(result.current.enabled).toBe(false);
  });

  it('切换后锁定偏好并写入本地存储', () => {
    const { ref } = createArtRoot({ width: 1920, height: 1080 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    act(() => result.current.toggle());

    expect(result.current.preference).toBe('portrait');
    expect(result.current.enabled).toBe(true);
    expect(localStorage.getItem(PORTRAIT_PREFERENCE_STORAGE_KEY)).toBe(
      'portrait',
    );
  });

  it('竖屏时再切换回到横屏', () => {
    const { ref } = createArtRoot({ width: 1080, height: 1920 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    act(() => result.current.toggle());

    expect(result.current.preference).toBe('landscape');
    expect(result.current.enabled).toBe(false);
    expect(localStorage.getItem(PORTRAIT_PREFERENCE_STORAGE_KEY)).toBe(
      'landscape',
    );
  });

  it('挂载时读取已保存的偏好', () => {
    localStorage.setItem(PORTRAIT_PREFERENCE_STORAGE_KEY, 'portrait');
    const { ref } = createArtRoot({ width: 1920, height: 1080 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    expect(result.current.preference).toBe('portrait');
    expect(result.current.enabled).toBe(true);
  });

  it('换集后重新按新视频比例判定', () => {
    const { ref, video } = createArtRoot({ width: 1080, height: 1920 });
    const { result } = renderHook(() => usePortraitPlayback(ref));
    expect(result.current.enabled).toBe(true);

    Object.defineProperty(video, 'videoWidth', {
      value: 1920,
      configurable: true,
    });
    Object.defineProperty(video, 'videoHeight', {
      value: 1080,
      configurable: true,
    });
    act(() => video.dispatchEvent(new Event('loadedmetadata')));

    expect(result.current.enabled).toBe(false);
  });

  it('忽略无效尺寸，不因黑屏帧误切竖屏', () => {
    const { ref, video } = createArtRoot({ width: 0, height: 0 });
    const { result } = renderHook(() => usePortraitPlayback(ref));

    act(() => video.dispatchEvent(new Event('loadedmetadata')));

    expect(result.current.aspectRatio).toBeNull();
    expect(result.current.enabled).toBe(false);
  });
});
