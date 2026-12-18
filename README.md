# 雪见樱的摄影小馆-定格时间的魔法

[人像写真与摄影手记](https://muscial.github.io/) · [摄影器材](https://muscial.github.io/gear/) · [编辑作品](https://muscial.github.io/admin/) · [样片与署名](CREDITS.md)

## 首页与器材

[首页](https://muscial.github.io/)默认展示黄昏跨海列车。切换到[星夜](https://muscial.github.io/?sky=night)、[晴昼](https://muscial.github.io/?sky=day)或[黄昏](https://muscial.github.io/?sky=evening)后，网址会记录当前场景，刷新和分享时保留选择。场景贯穿首页、写真集和摄影手记。移动鼠标或轻触水面可改变视角并激起涟漪。右上方可暂停场景，开启系统「减少动态效果」时默认静止。

点击底部照片切换组照，点击大图或「查看组照」打开相册。手机可在画面上左右滑动。三个场景共用轻量预览，切换时会立即响应。高清背景加载失败时可再次点击当前场景重试。

后台给新上传或重新编辑的照片自动生成预览图和缩略图，首页、写真集和手记按需加载。点击组照中的照片查看大图。旧作品只提供原图时仍可显示。

点首页右上角的「音乐」选择电影，再点播放。默认是《你的名字。》的《三葉のテーマ》，还可切换到《天气之子》的《Grand Escape》和《铃芽之旅》的《すずめ feat. 十明》。收起播放器可边听边看照片，关闭面板会停止播放。本站按需加载 Apple Music 官方播放器，未登录时实测每首可试听约 30 秒。曲目可用性与播放时长由平台决定，面板也提供网易云音乐单曲链接。

[佳能 EOS R8](https://muscial.github.io/gear/#body)、[RF45mm F1.2 STM](https://muscial.github.io/gear/#lens)、[神牛 V1 mid C](https://muscial.github.io/gear/#flash) 和 [卡色 67 mm 可调 ND + CPL 滤镜](https://muscial.github.io/gear/#filter) 可分别分享。拖动或按方向键旋转器材，可在机身页装卸镜头，在闪光灯页开关造型灯，在滤镜页拖动滑块调节减光。三维外观参考厂商公开产品图，滤镜刻度和透光变化为视觉示意。器材信息与样片的拍摄参数相互独立。

器材页代码和 Three.js 许可位于 gear 目录，银河背景为 assets/milkyway.webp。不支持 WebGL 2 的设备会显示相应器材的静态渲染图。

三个场景均配有横版与竖版构图，背景插画在 assets/harbor 目录。晴昼与星夜的天空、主云和岸景由原画分层导出，assets/wind.js 仅移动主云。assets/harbor.js 负责分裂流星与尾迹、桥上车流和渡船，assets/windows.js 记录原画窗灯坐标。黄昏切换到跨海列车后，assets/rail.js 按需载入夕阳、主云、远桥、列车和近拱。启用省流量或减少动态效果时，黄昏默认显示插画静帧。旧海港版本保存在 [backup/yukimi-harbor](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-harbor)，更早的版本保存在 [backup/yukimi-flow](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-flow)。

## 首次换图

1. 打开编辑后台，点「新建」或选择作品，填写标题、拍摄日期、地点、分类和正文。段落用空行隔开。副标题可用中文、日文或英文，简短英文会以手写体显示。
2. 拖入照片或点「添加照片」。点图片可调整裁切、角度、亮度、对比度和饱和度。图片会压缩为最长边不超过 2560 像素的 WebP，浏览器不支持 WebP 编码时使用 JPEG。应用调整会替换草稿里的版本，请另存摄影原片。
3. 用左右箭头排序，第一张照片用作封面。「封面取景」单独调整电脑与手机的显示位置，组照中仍展示完整照片。上下移动作品可调整顺序，前五组进入首页，第一组优先显示。人像封面会出现在首屏大图、缩略图与写真集。有正文的作品会出现在摄影手记中。
4. 点「预览」查看本篇。草稿自动保存在当前站点和浏览器的 IndexedDB，清除网站数据会移除草稿。发布前请保留原片和文字备份。
5. 点「发布」，输入仅授权给 Muscial/muscial.github.io 的 GitHub [细粒度令牌](https://github.com/settings/personal-access-tokens/new)。选择 Repository permissions 下的 Contents 为 Read and write。建议设置较短的有效期。浏览器只在本次发布时把令牌发给 GitHub API，网站代码不存储令牌。

## 发布和版本

加载和场景切换优化前的版本保存在 [backup/yukimi-orbit](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-orbit)。

编辑器可以公开访问，写入权限由 GitHub 验证。发布会把照片和 content.json 合并为默认分支的一次提交，随后 GitHub Pages 部署。若内容已变化，先保留本地改动，确认部署完成，再重新载入网站内容并合并改动。

移除照片只更新页面内容，已发布的文件和 Git 历史仍会保留。网站和仓库公开，请只上传取得公开授权的照片。

器材和音乐更新前的站点保存在 [backup/yukimi-type](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-type)。字体改版前的站点保存在 [backup/yukimi-sakura](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-sakura)。上一个星空版本保存在 [backup/haru-starfall](https://github.com/Muscial/muscial.github.io/tree/backup/haru-starfall)。海岸主题保存在 [backup/haru-coast](https://github.com/Muscial/muscial.github.io/tree/backup/haru-coast)。旧版网站保存在 [backup/before-studio-20261217](https://github.com/Muscial/muscial.github.io/tree/backup/before-studio-20261217)，提交为 cd38fff19f3a6a16c17b10d23b2f138ba4a712a5。需要恢复时从该分支取回站点文件，在默认分支创建一次恢复提交即可。

页面使用 HTML、CSS、JavaScript、Canvas 和 Three.js，无构建步骤。用静态 HTTP 服务器打开根目录即可预览。图标来自 Lucide，标题、导航和手写题注分别使用 Shippori Mincho B1、Zen Kaku Gothic New 和 Klee One。简体中文缺字由 Noto Serif SC 和 Noto Sans SC 补齐。字体按现有内容裁剪，文件及许可见 assets/type 目录。新增的生僻字会使用设备中已安装的字体。
