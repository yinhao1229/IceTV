export type KnownDoubanType =
  | 'movie'
  | 'tv'
  | 'show'
  | 'anime'
  | 'duanju'
  | 'custom';
export type DoubanType = KnownDoubanType | string;

const DOUBAN_TYPES = new Set<KnownDoubanType>([
  'movie',
  'tv',
  'show',
  'anime',
  'duanju',
  'custom',
]);

// 短剧没有上游榜单接口，整条频道只有「短剧」一种查询，不提供筛选
export const DUANJU_TYPE = 'duanju';
export const DUANJU_CATEGORY = '短剧';

export function normalizeDoubanType(
  value: string | string[] | null | undefined,
): KnownDoubanType {
  return typeof value === 'string' && DOUBAN_TYPES.has(value as KnownDoubanType)
    ? (value as KnownDoubanType)
    : 'movie';
}

export function getDoubanPageTitle(type: DoubanType): string {
  return type === 'movie'
    ? '电影'
    : type === 'tv'
      ? '剧集'
      : type === 'anime'
        ? '动漫'
        : type === 'show'
          ? '综艺'
          : type === DUANJU_TYPE
            ? '短剧'
            : '自定义';
}

export function getDoubanActivePath(type: DoubanType): string {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  const queryString = params.toString();
  return `/douban${queryString ? `?${queryString}` : ''}`;
}
