# ToolBox - 文件转换工具网站

基于 Vue 3 + Vite + Tailwind CSS 开发的文件格式转换与图片处理工具集。

## 功能特性

### 图片处理
- **图片格式转换** - 支持 JPG、PNG、WEBP、BMP 等格式互转
- **图片压缩** - 智能压缩图片体积，保持画质
- **图片高级转换** - 调整尺寸、裁剪比例、旋转、翻转
- **图片去水印** - 涂抹区域进行智能修复（基于邻近像素填充算法）

### PDF 工具
- **图片转 PDF** - 将多张图片合并为 PDF 文件，支持页面方向与尺寸设置
- **PDF 转图片** - 将 PDF 页面转为高清 PNG/JPG/WEBP 图片

### 设计特点
- 精美现代的 Bento 网格布局
- 深色/浅色主题切换
- 流畅的 GSAP 入场动画
- 完全响应式设计，适配移动端
- 移动端底部浮动导航栏
- 所有处理均在浏览器本地完成，保护隐私

## 技术栈

- Vue 3 + Composition API + TypeScript
- Vite
- Tailwind CSS
- GSAP（动画）
- Lucide Vue（图标）
- pdf-lib（PDF 生成）
- pdfjs-dist（PDF 渲染）
- JSZip（文件打包）

## 开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 注意事项

- PDF 转图片功能依赖 pdfjs-dist，会自动从 CDN 加载 worker
- 文件大小限制：单次处理不超过 20MB
- 大文件处理时可能需要等待
- 图片去水印功能使用简单的邻近像素填充算法，复杂水印效果可能有限
