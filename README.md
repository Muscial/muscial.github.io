# 雪见樱的摄影小馆-定格时间的魔法

[人像写真与摄影手记](https://muscial.github.io/) · [机身与镜头](https://muscial.github.io/gear/) · [编辑作品](https://muscial.github.io/admin/) · [样片与署名](CREDITS.md)

## 首页与器材

[星夜](https://muscial.github.io/?sky=night)、[晴昼](https://muscial.github.io/?sky=day)和[黄昏](https://muscial.github.io/?sky=evening)共用一片贯穿首页、写真集和摄影手记的动态背景。首页默认星夜，选择会在当前标签页保留。移动鼠标或轻触水面可改变视角并激起涟漪。右上方可暂停场景，开启系统「减少动态效果」时默认静止。

点击底部照片切换组照，点击大图或「查看组照」打开相册。手机可在画面上左右滑动。

[机身](https://muscial.github.io/gear/#body)和[镜头](https://muscial.github.io/gear/#lens)可分别分享。器材相关内容位于 gear/index.html，机身和镜头插画位于 assets/r8.svg 和 assets/rf45.svg，星空与门景位于 assets/starfall.webp 和 assets/threshold.webp。页面内的参数来自佳能日本官网，插画用于示意。器材资料与样片的拍摄参数相互独立。

## 首次换图

1. 打开编辑后台，点「新建」或选择作品，填写标题、拍摄日期、地点、分类和正文。段落用空行隔开。副标题可用中文、日文或英文，简短英文会以手写体显示。
2. 拖入照片或点「添加照片」。点图片可调整裁切、角度、亮度、对比度和饱和度。图片会压缩为最长边不超过 2560 像素的 WebP，浏览器不支持 WebP 编码时使用 JPEG。应用调整会替换草稿里的版本，请另存摄影原片。
3. 用左右箭头排序，第一张照片用作封面。「封面取景」单独调整电脑与手机的显示位置，组照中仍展示完整照片。上下移动作品可调整顺序，前五组进入首页，第一组优先显示。人像封面会出现在首屏大图、缩略图与写真集。有正文的作品会出现在摄影手记中。
4. 点「预览」查看本篇。草稿自动保存在当前站点和浏览器的 IndexedDB，清除网站数据会移除草稿。发布前请保留原片和文字备份。
5. 点「发布」，输入仅授权给 Muscial/muscial.github.io 的 GitHub [细粒度令牌](https://github.com/settings/personal-access-tokens/new)。选择 Repository permissions 下的 Contents 为 Read and write。建议设置较短的有效期。浏览器只在本次发布时把令牌发给 GitHub API，网站代码不存储令牌。

## 发布和版本

编辑器可以公开访问，写入权限由 GitHub 验证。发布会把照片和 content.json 合并为默认分支的一次提交，随后 GitHub Pages 部署。若内容已变化，先保留本地改动，确认部署完成，再重新载入网站内容并合并改动。

移除照片只更新页面内容，已发布的文件和 Git 历史仍会保留。网站和仓库公开，请只上传取得公开授权的照片。

字体改版前的站点保存在 [backup/yukimi-sakura](https://github.com/Muscial/muscial.github.io/tree/backup/yukimi-sakura)。上一个星空版本保存在 [backup/haru-starfall](https://github.com/Muscial/muscial.github.io/tree/backup/haru-starfall)。海岸主题保存在 [backup/haru-coast](https://github.com/Muscial/muscial.github.io/tree/backup/haru-coast)。旧版网站保存在 [backup/before-studio-20261217](https://github.com/Muscial/muscial.github.io/tree/backup/before-studio-20261217)，提交为 cd38fff19f3a6a16c17b10d23b2f138ba4a712a5。需要恢复时从该分支取回站点文件，在默认分支创建一次恢复提交即可。

页面使用原生 HTML、CSS、JavaScript、Canvas 和 Web Audio，无构建步骤。用静态 HTTP 服务器打开根目录即可预览。图标来自 Lucide，标题、导航和手写题注分别使用 Shippori Mincho B1、Zen Kaku Gothic New 和 Klee One。简体中文缺字由 Noto Serif SC 和 Noto Sans SC 补齐。字体按现有内容裁剪，文件及许可见 assets/type 目录。新增的生僻字会使用设备中已安装的字体。
