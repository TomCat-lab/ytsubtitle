# YouTube 字幕提取器

输入 YouTube 视频链接，自动提取字幕，支持视频同步播放、全文搜索和导出 TXT 文件。

## 功能

- 🎬 视频同步播放 — 嵌入 YouTube 播放器，字幕与视频实时同步
- 📝 自动提取字幕 — 支持多语言自动回退（中文、英文等）
- 🔍 字幕全文搜索 — 实时搜索字幕内容，高亮匹配结果
- 📥 导出 TXT 文件 — 一键导出带时间轴的字幕文本
- 📋 复制全文 — 快速复制所有字幕内容

## 技术栈

- **后端**: Node.js + Express
- **前端**: 原生 HTML/CSS/JavaScript
- **字幕提取**: youtube-transcript
- **代理支持**: undici ProxyAgent（国内网络环境）

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
node server.js
```

访问 http://localhost:3000

### 代理配置（国内用户）

如需通过代理访问 YouTube，启动前设置环境变量：

```powershell
# PowerShell
$env:HTTPS_PROXY="http://127.0.0.1:7890"
node server.js
```

```bash
# Bash / Zsh
HTTPS_PROXY=http://127.0.0.1:7890 node server.js
```

## 使用方法

1. 打开首页，输入 YouTube 视频链接
2. 点击「提取字幕」
3. 在视频页面查看字幕列表，支持搜索和导出

## 项目结构

```
ytsubtitle/
├── server.js           # Express 服务端
├── public/
│   ├── index.html      # 首页
│   └── video.html      # 视频播放+字幕页
├── package.json
└── LICENSE
```

## License

[MIT](LICENSE)