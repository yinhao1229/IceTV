import {
  mobileHeadingClass,
  panelScrollClass,
  sidePanelClass,
  videoFrameClass,
  videoStageClass,
} from './player-layout-classes';

describe('player-layout-classes', () => {
  describe('videoFrameClass', () => {
    it('竖屏脱离 16:9，居中吃满高度', () => {
      const cls = videoFrameClass(true);
      expect(cls).toContain('flex-1');
      expect(cls).toContain('items-center');
      expect(cls).not.toContain('aspect-video');
    });

    it('横屏保持 16:9 自适应', () => {
      const cls = videoFrameClass(false);
      expect(cls).toContain('aspect-video');
      expect(cls).not.toContain('items-center');
    });
  });

  describe('videoStageClass', () => {
    it('竖屏锁 9:16', () => {
      expect(videoStageClass(true)).toContain('aspect-[9/16]');
    });

    it('横屏铺满外框', () => {
      expect(videoStageClass(false)).toBe('absolute inset-0');
    });
  });

  describe('mobileHeadingClass', () => {
    it('竖屏让位给画面', () => {
      const cls = mobileHeadingClass(true);
      expect(cls.split(' ')).toContain('hidden');
    });

    it('横屏正常显示', () => {
      const cls = mobileHeadingClass(false);
      expect(cls.split(' ')).not.toContain('hidden');
      expect(cls).toContain('md:hidden');
    });
  });

  describe('sidePanelClass', () => {
    const base = {
      isPanelCollapsed: false,
      mobilePanelAlwaysVisible: false,
    };

    it('竖屏展开时贴底可见', () => {
      const cls = sidePanelClass({ ...base, portrait: true });
      expect(cls).toContain('translate-y-0');
      expect(cls).toContain('rounded-t-2xl');
    });

    it('竖屏收起时滑出屏幕', () => {
      const cls = sidePanelClass({
        ...base,
        portrait: true,
        isPanelCollapsed: true,
      });
      expect(cls).toContain('translate-y-full');
      expect(cls).not.toContain('translate-y-0');
    });

    it('横屏不套抽屉样式', () => {
      const cls = sidePanelClass({ ...base, portrait: false });
      expect(cls).not.toContain('translate-y');
      expect(cls).not.toContain('rounded-t-2xl');
      expect(cls).toContain('split:w-[21rem]');
    });

    it('横屏收起且移动端面板常驻时保留占位', () => {
      const cls = sidePanelClass({
        portrait: false,
        isPanelCollapsed: true,
        mobilePanelAlwaysVisible: true,
      });
      expect(cls).toContain('mt-3 flex-1');
      expect(cls).toContain('split:max-w-0');
    });

    it('横屏收起且非常驻时隐藏', () => {
      const cls = sidePanelClass({
        portrait: false,
        isPanelCollapsed: true,
        mobilePanelAlwaysVisible: false,
      });
      expect(cls.split(' ')).toContain('hidden');
    });
  });

  describe('panelScrollClass', () => {
    it('竖屏限高避免抽屉顶出屏幕', () => {
      expect(panelScrollClass(true)).toContain('max-h-[58dvh]');
    });

    it('横屏不限高', () => {
      expect(panelScrollClass(false)).toBe('');
    });
  });
});
