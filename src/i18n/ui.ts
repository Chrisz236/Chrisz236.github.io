export const locales = ['en', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const htmlLang: Record<Locale, string> = { en: 'en', zh: 'zh-Hans' };
export const localeName: Record<Locale, string> = { en: 'EN', zh: '中文' };

export const ui = {
  en: {
    'nav.work': 'Work',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'home.featured': 'Featured case study',
    'home.more': 'Research & hardware',
    'home.readCase': 'Read the case study',
    'home.about': 'About',
    'home.contact': 'Get in touch',
    'kind.product': 'Product',
    'kind.research': 'Research',
    'kind.hardware': 'Hardware',
    'project.back': 'All work',
    'project.contents': 'Contents',
    'project.overview': 'Overview',
    'home.index': 'Index',
    'home.visit': 'Visit',
    'project.next': 'Next',
    'project.pending': 'The full write-up is on its way.',
    'footer.source': 'Source',
    'switch.label': 'Switch language',
    'about.more': 'More about me',
    'about.role': 'Role',
    'about.focus': 'Focus',
    'about.now': 'Now',
    'about.based': 'Based in',
    'about.email': 'Email',
  },
  zh: {
    'nav.work': '作品',
    'nav.about': '关于',
    'nav.contact': '联系',
    'home.featured': '主打案例',
    'home.more': '研究与硬件',
    'home.readCase': '阅读完整案例',
    'home.about': '关于我',
    'home.contact': '联系我',
    'kind.product': '产品',
    'kind.research': '研究',
    'kind.hardware': '硬件',
    'project.back': '全部作品',
    'project.contents': '目录',
    'project.overview': '概览',
    'home.index': '索引',
    'home.visit': '访问',
    'project.next': '下一个',
    'project.pending': '完整内容正在整理中。',
    'footer.source': '源码',
    'switch.label': '切换语言',
    'about.more': '更多关于我',
    'about.role': '角色',
    'about.focus': '方向',
    'about.now': '现状',
    'about.based': '所在地',
    'about.email': '邮箱',
  },
} as const;

export type UIKey = keyof (typeof ui)['en'];

export function useT(lang: Locale) {
  return (key: UIKey) => ui[lang][key];
}

export function otherLocale(lang: Locale): Locale {
  return lang === 'en' ? 'zh' : 'en';
}

/** Swap the leading locale segment of a pathname. */
export function switchPath(pathname: string, to: Locale) {
  return pathname.replace(/^\/(en|zh)(?=\/|$)/, `/${to}`);
}
