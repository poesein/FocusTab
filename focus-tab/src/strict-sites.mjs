// These entries are shared by the native rules, the deadline guard and the UI.
export const STRICT_SITES = [
  ['bilibili.com'], ['bilibili.tv'], ['b23.tv'], ['bilivideo.com'], ['bilivideo.cn'], ['zhihu.com'],
  ['tophub.today'], ['ablesci.com', '/tophot'], ['toutiao.com'],
  ['thepaper.cn'], ['news.qq.com'], ['news.sina.com.cn'], ['news.sohu.com'],
  ['news.163.com'], ['163.com', '/news'], ['163.com', '/dy/article'],
  ['new.qq.com'], ['view.inews.qq.com'], ['sohu.com', '/a'],
];
export const STRICT_RULE_BASE = 60000;
const escapeRegex = (value) => value.replaceAll('.', '\\.');
const patterns = STRICT_SITES.map(([domain, path]) =>
  '^https?://(?:[^/?#@]+@)?(?:[a-z0-9-]+\\.)*' + escapeRegex(domain) +
  '\\.?(?::[0-9]+)?' + (path ? escapeRegex(path) + '(?:/|[?#]|$)' : '(?:/|[?#]|$)')
);
const expressions = patterns.map((pattern) => new RegExp(pattern, 'i'));
export const strictSite = (url) => typeof url === 'string' && expressions.some((re) => re.test(url));

export function strictRules(origin, verified = false) {
  return patterns.map((pattern, index) => ({
    id: STRICT_RULE_BASE + index,
    // The generic paid pass has priority 10. Until model verification succeeds
    // these rules also apply to a paid pass acquired on any other website.
    priority: verified ? 5 : 20,
    action: origin ? { type: 'redirect', redirect: {
      regexSubstitution: origin + 'blocked.html#raw=\\0',
    } } : { type: 'block' },
    condition: { regexFilter: pattern + '.*', isUrlFilterCaseSensitive: false, resourceTypes: ['main_frame'] },
  }));
}

export function nextMidnight(now) {
  const day = new Date(now);
  day.setHours(24, 0, 0, 0);
  return day.getTime();
}
