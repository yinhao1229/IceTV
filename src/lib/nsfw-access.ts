import type { AdminConfig } from '@/types/admin';

/** 判定所需的最小用户信息，避免依赖服务端鉴权模块。 */
export type NsfwAccessSubject =
  | {
      username?: string | null;
      role?: 'owner' | 'admin' | 'user';
      isOwner?: boolean;
      userAccess?: { tags?: string[] } | null;
    }
  | null
  | undefined;

/**
 * NSFW 模式（关闭黄标过滤）是否对该用户生效。
 *
 * 真相源：SiteConfig.DisableYellowFilter 为总开关，SiteConfig.NsfwAccess 决定
 * 范围（all / groups），groups 下只有 allowNsfw 为 true 的用户组成员可见。
 * 站长与管理员不受组限制。
 */
export function canUserAccessNsfw(
  user: NsfwAccessSubject,
  config: Readonly<AdminConfig>,
): boolean {
  if (config.SiteConfig?.DisableYellowFilter !== true) return false;
  if (config.SiteConfig.NsfwAccess !== 'groups') return true;
  if (!user) return false;
  if (user.isOwner || user.role === 'owner' || user.role === 'admin') {
    return true;
  }

  const tags = user.userAccess?.tags ?? [];
  if (tags.length === 0) return false;

  return (config.UserConfig?.Tags ?? []).some(
    (group) => group.allowNsfw === true && tags.includes(group.name),
  );
}

/** 搜索链路只需要“是否关闭黄标过滤”这一个布尔。 */
export function resolveDisableYellowFilter(
  user: NsfwAccessSubject,
  config: Readonly<AdminConfig>,
): boolean {
  return canUserAccessNsfw(user, config);
}
