# 富春画境

[打开《富春山居图》在线展览](https://quzikun-yixian.github.io/fuchun-mountains/)

从《剩山图》山麓的屋舍出发，向左沿江经过《无用师卷》的村落、长松、渔舟，最后停在一座高峰前。五个视点共用一座用 Blender 建成的山水模型。

![长松夹岸的网页实时渲染](model/pines.jpg)

## 怎样游览

- **三维漫游**　点「入画漫游」，按住左键拖动可环绕和俯仰。滚轮缩放，按住 Shift 或鼠标右键拖动可平移。触屏可单指旋转、双指平移或缩放。
- **看模型**　右侧可俯瞰、自动环绕、缩放、复位、隐藏界面。右上角「线框」显示真实的三角网格。下方的「自动巡游」沿江经过五景。
- **对照原卷**　将原作局部与同宽高比的三维取景并置。三维一侧仍可转动和缩放。点「笔墨细读」或景中朱点，可从十一处细节回到原卷。
- **原卷鉴赏**　在含题字与题跋的两段馆藏影像中拖动、放大、自动展卷。可用缩略图和「卷中索引」定位。「山水合璧」仅将现存画心等高并置，中间留缝。
- **画卷往事**　从 1347 年到 2011 年的七个章节，附原卷细节和馆藏史料出处。点击右上角的展览说明可查看图源与参考资料。

左右方向键切换景物、移动原卷或切换年代，Esc 返回。声音默认关闭，可点右上角波形开启合成环境音。浏览器需要 WebGL 2 才能显示三维山水和立体卷轴。无法启用时显示原画局部，仍可平展原卷和阅读往事。

![剩山图原作与三维推演的并排对照](model/comparison.jpg)

## 画卷与三维空间

《富春山居图》随着手卷的展开不断改变视点。建模时参照了五处画面的峰形、坡脚、洲岸、树林、房舍和舟楫。山背、各处间的距离、物体的高度和卷外地形由建模者推演。景名为本展拟定。模型不能用来推断元代富春江的实测地貌或缺失画心的原貌。

[Blender 工程](model/Fuchun.blend)包含 6 个集合、2,234 个网格对象、97 份复用的网格数据和 5 台相机。可在时间线第 1、51、101、151、201 帧切换视点。山坡上的皴线沿地表落笔，树干、松针、屋架、船体和钓者都可以绕到背面观察。工程含基础材质和光照，浏览器中的纸色、墨色浓淡、边缘渗化和水纹由 [Three.js 渲染程序](src/world.js) 实时绘制。

[《剩山图》影像](https://commons.wikimedia.org/wiki/File:富春山居圖%28剩山圖%29.jpg)与[《无用师卷》影像](https://commons.wikimedia.org/wiki/File:富春山居圖%28無用師卷%29.jpg)取自 Wikimedia Commons 标为公有领域的文件。原作分藏于浙江省博物馆与台北故宫博物院。网页按影像原分辨率切片并转为 WebP。首页五个大字取自《剩山图》卷前题字，重新横排。渲染用的纸纹取自《无用师卷》空白处。虚拟装裱只作展示。

## 在本地运行

使用 Node.js 22.12 或更高版本。仓库已包含可直接加载的 [river.glb](public/river.glb)，运行网页无需安装 Blender。

```sh
npm ci
npm run dev
```

`npm run build` 生成相对路径部署包 `dist/`。GitHub Pages 使用 `gh-pages` 分支。执行 `npm run offline` 可生成能在浏览器直接打开的单文件 `offline/富春山居图.html`。

## 重建模型

使用 Blender 5.2.4 和 gltfpack 1.3.0。在仓库根目录执行下列命令。脚本创建空白场景并覆盖工程及导出文件，手动修改过的工程请先另存。

```sh
blender --background --factory-startup --python-exit-code 1 --python model/landscape.py
npm run pack:model
```

[建模脚本](model/landscape.py)在写出工程后将山水导出到 `.work/river.glb`。第二条命令合并重复的网格、启用 GPU 实例化，生成网页使用的压缩模型。相机和对照画幅在 [views.js](src/views.js)，视野剔除及地面高度检测在 [terrain.js](src/terrain.js)。

图像与史料链接见 [content.js](src/content.js)。网页使用 [Noto Serif SC 字符子集](public/OFL.txt)、[Three.js](public/THREE-LICENSE.txt) 和 [meshoptimizer](public/MESHOPT-LICENSE.txt)。
