'use client';

/**
 * 竖屏短剧选集抽屉的拖拽把手（fork 独有）
 *
 * 单独成文件，让 PlayerPageLayout.tsx 里只保留一行渲染，
 * 上游改该组件旁的抽屉结构时不会连带冲突。
 */
export function PortraitPanelHandle({ onToggle }: { onToggle: () => void }) {
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-label='收起选集'
      className='flex w-full justify-center py-2'
    >
      <span className='h-1 w-10 rounded-full bg-black/15 dark:bg-white/25' />
    </button>
  );
}
