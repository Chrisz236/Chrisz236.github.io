import type { Locale } from '../i18n/ui';

export const site = {
  name: 'Chris Zhang',
  fullName: 'Haolin (Chris) Zhang',
  email: 'zhanghaolin66@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/Chrisz236' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/haolin-zhang-534530231' },
    { label: 'Hugging Face', url: 'https://huggingface.co/ChrisZhang312' },
    { label: 'Medium', url: 'https://medium.com/@zhanghaolin66' },
  ],
};

export const profile: Record<
  Locale,
  { role: string; focus: string; intro: string; about: string[]; location: string; coords: string; hudSun: string; status: [string, string]; photoAlt: string; photoCaption: string }
> = {
  en: {
    role: 'Applied AI / ML Systems Engineer',
    focus: 'LLM agents · Post-training & evaluation · Efficient inference',
    intro:
      'I build AI systems that are not only capable, but reliable, efficient, and useful in practice.',
    about: [
      'My work sits at the intersection of LLM agents, model post-training and evaluation, and efficient inference. I enjoy working across the stack — from experimenting with models and designing agent workflows to building the infrastructure and evaluation pipelines that make them hold up under real-world constraints.',
      'I care about understanding why AI systems succeed or fail, measuring improvements rigorously, and turning research ideas into working software. I am currently an M.S. student in Computer Science and a Graduate Research Assistant at Texas A&M University.',
    ],
    location: 'College Station, Texas',
    coords: '30.6°N 096.3°W',
    hudSun: 'Solar declination, today',
    status: ['M.S. Computer Science', 'Texas A&M University'],
    photoAlt: 'Chris Zhang at his desk at night, lit by the screen, with a rendered Earth on the monitor behind him.',
    photoCaption: 'At the desk, with PocketEarth on the left monitor.',
  },
  zh: {
    role: '应用 AI / 机器学习系统工程师',
    focus: 'LLM Agent · 后训练与评测 · 高效推理',
    intro: '我想做的 AI 系统，不只是有能力，更要可靠、高效，并且在真实场景里真正有用。',
    about: [
      '我的工作集中在 LLM Agent、模型后训练与评测、以及高效推理的交叉地带。我喜欢全栈地做事：从模型实验、Agent 工作流设计，到让它们在真实约束下跑得住的基础设施和评测管线。',
      '我在意的是弄清楚 AI 系统为什么成功、为什么失败，用严谨的方式衡量改进，并把研究想法变成能用的软件。目前我在 Texas A&M University 攻读计算机科学硕士，同时担任研究助理。',
    ],
    location: 'College Station, Texas',
    coords: '30.6°N 096.3°W',
    hudSun: '今日太阳赤纬',
    status: ['计算机科学硕士在读', 'Texas A&M University'],
    photoAlt: 'Chris Zhang 夜晚坐在书桌前，屏幕的光照在脸上，身后的显示器上是一颗渲染出来的地球。',
    photoCaption: '书桌前，左侧显示器上运行着 PocketEarth。',
  },
};
