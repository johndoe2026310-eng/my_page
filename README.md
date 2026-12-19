# 郑耿胜 · 个人网站

> 清远职业技术学院 · 信息技术与创意设计学院 · 2025级云计算技术应用2班 · 学号 `25510206030245`

主题：**向云而行，向上生长** —— 以“星夜校园”为视觉灵感，记录校园生活、云计算专业学习与成长规划。
纯静态网页（HTML5 + CSS3 + 原生 JavaScript），无需安装任何依赖，直接用浏览器打开 `index.html` 即可浏览。

- **学号**：`25510206030245`
- **QQ 邮箱**：`3437542556@qq.com`
- **微信号**：`ill-person`

## 目录结构

```text
├── index.html              # 首页（姓名、学号、班级、访客留言板）
├── css/style.css           # 全站样式
├── js/main.js              # 交互：菜单、滚动动画、灯箱、复制、免登录留言板
├── images/
│   ├── school.jpg          # 校园实拍
│   ├── campus-night.jpg    # 星夜校园插画
│   ├── wechat.png          # 微信名片
│   └── avatar.jpg          # 头像
└── pages/                  # 二级页面
    ├── about.html          # 关于我（含网站设计思路）
    ├── school.html         # 我的学校
    ├── major.html          # 我的专业
    ├── gallery.html        # 校园影像
    ├── plan.html           # 成长规划
    ├── contact.html        # 联系我（微信名片、QQ邮箱、免登录留言墙）
    └── study/              # 三级页面：学习笔记
        ├── linux.html
        ├── network.html
        └── cloud.html
```

## 作品说明

- 页面深度 3 层（首页 → 栏目页 → 学习笔记），子页面共 9 个。
- 所有文件与文件夹均使用英文 / 数字命名，首页文件为 `index.html`。
- 每个子页面都有面包屑导航、上一页 / 下一页与“返回首页 / 返回上级”按钮；外部链接在新窗口打开。
- 首页与联系页内置**免登录留言板**：前端已对接自有域名接口 `https://comments.sjskkwdm.cyou/api/comments`（Cloudflare Workers + D1，国内可直连），离线浏览或接口尚未部署时自动切换为本机浏览器预览模式。
- 响应式布局，电脑、平板、手机均可正常浏览。
