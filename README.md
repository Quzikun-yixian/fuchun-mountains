# 富春画境

[在线展览 · 富春山居图](https://quzikun-yixian.github.io/fuchun-mountains/)

沿手卷从右向左的顺序，走过剩山初晓、江村人家、松风烟雨、渔舟唱晚和孤峰夜月。

- **沉浸漫游**　拖动、滚轮或双指缩放。点光标或「笔墨细读」可查看原画局部。「自动巡游」带你走过全部五景。声音默认关闭，点右上方波形开启。
- **原卷鉴赏**　两段馆藏影像均含题跋。拖动展卷，点下方缩略图或「卷中索引」定位。「山水合璧」只将现存画心等高并置，缝隙没有复原的含义。
- **画卷往事**　七篇图文从 1347 年延伸到 2011 年，从文中可回到画卷相应位置。
- 左右方向键切换场景、移动长卷或切换年代，Esc 返回。支持 WebGL 2 的浏览器可呈现立体景观和卷轴。没有 WebGL 2 时使用静态景观和可缩放的平面原卷。

## 本地运行

使用 Node.js 22.12 或更高版本。运行 `npm ci` 和 `npm run dev` 开发。运行 `npm run build` 生成相对路径部署包 `dist/`。运行 `npm run offline` 生成可双击打开的单文件 `offline/富春山居图.html`。线上版本使用 GitHub Pages 的 gh-pages 分支。

## 关于影像

[《剩山图》影像](https://commons.wikimedia.org/wiki/File:富春山居圖(剩山圖).jpg)与[《无用师卷》影像](https://commons.wikimedia.org/wiki/File:富春山居圖(無用師卷).jpg)取自 Wikimedia Commons 公有领域文件，原作分藏浙江省博物馆和台北故宫博物院。网页按原分辨率切片并转为 WebP。历史资料、馆藏和图像链接见页面右上角展览说明与 `src/content.js`。

三维漫游取材于上述原卷中的山形、屋舍、渔船与松林。写实景观和首页题字由 AI 辅助创作。山水以 Depth Anything V2 Small 估计的相对深度重建为有视点范围限制的网格，配合 Three.js 透视相机、水纹、雾气、飞鸟及程序合成声景，属于艺术演绎。展卷使用程序化的卷轴、织锦与纸面弯曲。场景与虚拟装裱均无意复原元代地形、原作年代的具体天气或文物实物状态。

字体使用 Noto Serif SC 字符子集，见 [OFL](public/OFL.txt)。三维引擎使用 [Three.js](https://threejs.org/)。
