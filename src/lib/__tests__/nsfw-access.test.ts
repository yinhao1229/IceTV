import {
  canUserAccessNsfw,
  resolveDisableYellowFilter,
} from '@/lib/nsfw-access';
import type { AdminConfig } from '@/types/admin';

function config(site: object = {}): AdminConfig {
  return {
    SiteConfig: { DisableYellowFilter: true, NsfwAccess: 'groups', ...site },
    UserConfig: {
      Tags: [
        { name: 'nsfw', enabledApis: [], allowNsfw: true },
        { name: 'vod', enabledApis: [] },
        { name: 'off', enabledApis: [], allowNsfw: false },
      ],
    },
  } as unknown as AdminConfig;
}

it('keeps the yellow filter when NSFW mode is off', () => {
  const user = { role: 'owner' as const };
  expect(canUserAccessNsfw(user, config({ DisableYellowFilter: false }))).toBe(
    false,
  );
  expect(
    resolveDisableYellowFilter(user, config({ DisableYellowFilter: false })),
  ).toBe(false);
});

it.each(['all', undefined, 'invalid'])(
  'opens NSFW to everyone when scope is %s',
  (NsfwAccess) => {
    expect(canUserAccessNsfw(null, config({ NsfwAccess }))).toBe(true);
  },
);

it('denies anonymous users when scope is groups', () => {
  expect(canUserAccessNsfw(null, config())).toBe(false);
  expect(canUserAccessNsfw(undefined, config())).toBe(false);
});

it.each(['owner', 'admin'] as const)(
  'allows %s regardless of group membership',
  (role) => {
    expect(canUserAccessNsfw({ role }, config())).toBe(true);
    expect(canUserAccessNsfw({ role, isOwner: true }, config())).toBe(true);
  },
);

it('allows the environment owner flag without a group', () => {
  expect(canUserAccessNsfw({ role: 'user', isOwner: true }, config())).toBe(
    true,
  );
});

it.each([
  [['nsfw'], true],
  [['vod', 'nsfw'], true],
  [['vod'], false],
  [['off'], false],
  [['missing'], false],
  [[], false],
  [undefined, false],
])('checks membership in any granting group: %j', (tags, expected) => {
  expect(
    canUserAccessNsfw({ role: 'user', userAccess: { tags } }, config()),
  ).toBe(expected);
});

it('ignores groups whose allowNsfw is not strictly true', () => {
  const loose = {
    SiteConfig: { DisableYellowFilter: true, NsfwAccess: 'groups' },
    UserConfig: {
      Tags: [{ name: 'loose', enabledApis: [], allowNsfw: 'yes' }],
    },
  } as unknown as AdminConfig;
  expect(
    canUserAccessNsfw({ role: 'user', userAccess: { tags: ['loose'] } }, loose),
  ).toBe(false);
});
