# 晴日照相馆

[人像写真与摄影手记](https://muscial.github.io/) · [编辑作品](https://muscial.github.io/admin/) · [样片与署名](CREDITS.md)

## 首次换图

1. 打开编辑后台，点「新建」或选择作品，填写标题、拍摄日期、地点、分类和正文。段落用空行隔开。副标题可用中文、日文或英文，简短英文会以手写体显示。
2. 拖入照片或点「添加照片」。点图片可调整裁切、角度、亮度、对比度和饱和度。图片会压缩为最长边不超过 2560 像素的 WebP，浏览器不支持 WebP 编码时使用 JPEG。应用调整会替换草稿里的版本，请另存摄影原片。
3. 用左右箭头排序，第一张照片用作封面。「封面取景」单独调整电脑与手机的显示位置，组照中仍展示完整照片。上下移动作品可调整顺序，前五组进入首页，第一组优先显示。有正文的作品会出现在摄影手记中。
4. 点「预览」查看本篇。草稿自动保存在当前站点和浏览器的 IndexedDB，清除网站数据会移除草稿。发布前请保留原片和文字备份。
5. 点「发布」，输入仅授权给 Muscial/muscial.github.io 的 GitHub [细粒度令牌](https://github.com/settings/personal-access-tokens/new)。选择 Repository permissions 下的 Contents 为 Read and write。建议设置较短的有效期。浏览器只在本次发布时把令牌发给 GitHub API，网站代码不存储令牌。

## 发布和版本

编辑器可以公开访问，写入权限由 GitHub 验证。发布会把照片和 content.json 合并为默认分支的一次提交，随后 GitHub Pages 部署。若内容已变化，先保留本地改动，确认部署完成，再重新载入网站内容并合并改动。

移除照片只更新页面内容，已发布的文件和 Git 历史仍会保留。网站和仓库公开，请只上传取得公开授权的照片。

旧版网站保存在 [backup/before-studio-20261217](https://github.com/Muscial/muscial.github.io/tree/backup/before-studio-20261217)，提交为 cd38fff19f3a6a16c17b10d23b2f138ba4a712a5。需要恢复时从该分支取回站点文件，在默认分支创建一次恢复提交即可。

页面使用原生 HTML、CSS、JavaScript、Canvas 和 Web Audio，无构建步骤。用静态 HTTP 服务器打开根目录即可预览。图标来自 Lucide，中文标题和英文签名使用 Noto Serif SC 子集与 Mrs Saint Delafield，许可文件见 assets 目录。
