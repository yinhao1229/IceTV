/**
 * 播放页布局类名（fork 独有：竖屏短剧）
 *
 * 上游 PlayerPageLayout.tsx 每次发版几乎都会动这里的 className（v0.7.7 新增
 * data-player-video / data-player-heading / data-player-sidebar 三个锚点）。
 * 为了让合并上游时不与竖屏分支互相覆盖，横屏、竖屏两套类名都集中在本文件，
 * 组件里只留函数调用。
 *
 * 升级上游后请人工比对本文件的 *_LANDSCAPE 常量与上游最新 PlayerPageLayout.tsx，
 * 上游改版时它们不会自动同步（这正是换来零冲突的代价）。
 */

export const PANEL_TRANSITION_CLASS =
  'duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]';

// 播放器外框：横屏走 16:9 自适应，竖屏脱离宽高比、居中吃满高度
const VIDEO_FRAME_LANDSCAPE =
  'relative aspect-video max-h-[38dvh] w-full flex-shrink-0 split:aspect-auto split:h-full split:max-h-none split:min-w-0 split:flex-1 phone-landscape:aspect-auto phone-landscape:max-h-none phone-landscape:min-h-0 phone-landscape:flex-1';
const VIDEO_FRAME_PORTRAIT =
  'relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden bg-black split:min-w-0 split:flex-1';

// 播放器承载层：竖屏锁 9:16，横屏铺满外框
const VIDEO_STAGE_LANDSCAPE = 'absolute inset-0';
const VIDEO_STAGE_PORTRAIT =
  'relative aspect-[9/16] h-full max-h-full w-auto max-w-full';

// 移动端标题区：竖屏让位给画面
const MOBILE_HEADING_BASE =
  'flex-shrink-0 px-4 pt-3 phone-landscape:hidden md:hidden';

// 右面板收起态（横屏）
const SIDE_PANEL_LANDSCAPE_COLLAPSED_EXPANDED =
  'mt-3 flex-1 split:ml-6 split:max-w-[21rem] split:opacity-100 xl:max-w-[24rem]';
const SIDE_PANEL_LANDSCAPE_COLLAPSED_COLLAPSED =
  'split:pointer-events-none split:ml-0 split:mt-0 split:block split:max-w-0 split:flex-none split:opacity-0';

// 竖屏选集抽屉：贴底滑入滑出
const SIDE_PANEL_PORTRAIT_BASE = `absolute inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[32rem] overflow-hidden rounded-t-2xl border-t border-black/10 bg-white shadow-[0_-12px_40px_rgba(0,0,0,0.45)] transition-transform ${PANEL_TRANSITION_CLASS} dark:border-white/10 dark:bg-neutral-900`;

export function videoFrameClass(portrait: boolean): string {
  return portrait ? VIDEO_FRAME_PORTRAIT : VIDEO_FRAME_LANDSCAPE;
}

export function videoStageClass(portrait: boolean): string {
  return portrait ? VIDEO_STAGE_PORTRAIT : VIDEO_STAGE_LANDSCAPE;
}

export function mobileHeadingClass(portrait: boolean): string {
  return portrait ? `${MOBILE_HEADING_BASE} hidden` : MOBILE_HEADING_BASE;
}

export function sidePanelClass({
  portrait,
  isPanelCollapsed,
  mobilePanelAlwaysVisible,
}: {
  portrait: boolean;
  isPanelCollapsed: boolean;
  mobilePanelAlwaysVisible: boolean;
}): string {
  if (portrait) {
    return `${SIDE_PANEL_PORTRAIT_BASE} ${
      isPanelCollapsed ? 'translate-y-full' : 'translate-y-0'
    }`;
  }

  const collapsed = isPanelCollapsed
    ? `${
        mobilePanelAlwaysVisible ? 'mt-3 flex-1' : 'hidden'
      } ${SIDE_PANEL_LANDSCAPE_COLLAPSED_COLLAPSED}`
    : SIDE_PANEL_LANDSCAPE_COLLAPSED_EXPANDED;

  return `min-h-0 overflow-hidden px-4 transition-[max-width,margin,opacity] ${PANEL_TRANSITION_CLASS} split:mt-0 split:h-full split:w-[21rem] split:flex-none phone-landscape:hidden md:px-0 xl:w-[24rem] ${collapsed}`;
}

// 竖屏抽屉内容限高，避免长选集把抽屉顶出屏幕
export function panelScrollClass(portrait: boolean): string {
  return portrait ? 'max-h-[58dvh] overflow-y-auto' : '';
}
