# HKUST Frontier AI Community Website

香港科技大学前沿人工智能社区 / HKUST Frontier AI Community 双语静态网站。

## 项目结构与验证

- 根目录保留八个 HTML 页面，现有地址、锚点及语言切换保持不变。
- assets/css/、assets/js/、assets/images/、assets/favicon/ 统一管理网页资源。
- 共享导航、页脚继续由单一 ES Module 生成；双语词条及 Talks 保留各自权威数据源。
- scripts/build_site.py 验证完整静态资源并输出 _site/；tests/ 验证重要工程契约。
- 不引入前端框架、npm 构建工具或额外 Python 依赖。

图片按用途归类，文件名使用小写英文与短横线，引用大小写与实际文件一致：

| 目录 | 用途 |
| --- | --- |
| `assets/images/brand/` | 社区品牌标识 |
| `assets/images/backgrounds/` | 首页、内页及行动区背景 |
| `assets/images/speakers/` | 讲者照片 |
| `assets/images/team/` | 团队头像 |

favicon、应用图标和 manifest 统一保留在 `assets/favicon/`。源码中的资源引用保持普通相对路径，发布构建统一生成缓存指纹；校验覆盖 HTML、CSS、JavaScript 图片与 manifest 引用。

布局间距由 `site.css` 的共享变量统一维护：区块留白按桌面、平板、手机使用 56、40、32px，标题与内容间距使用 24、24、20px，卡片网格使用 16px。移动端首屏内容另计固定导航高度，避免遮挡；成员行高和嵌入播放器保留各自的尺寸契约。

本地检查并生成与线上相同的静态网站：

    python3 -m unittest discover -s tests -p 'test_*.py' -v
    python3 scripts/build_site.py --build

直接启动静态服务器可查看源码；_site/ 为可部署产物。资源统一使用发布时生成的内容指纹版本。

## SEO 与元信息

首页 canonical 定义公开站点域名，首页 Open Graph 图片定义共享分享图、尺寸与替代说明；每页的 title 和 description 定义该页语义。构建脚本据此统一维护 canonical、Open Graph、Twitter Card 和 WebPage / WebSite JSON-LD，不复制个人站的身份、账号或个人资料。JSON-LD 使用精确 CSP 哈希，不开放内联脚本权限。

英文静态正文由现有 `i18n.js` 字典同步，不另建内容源。修改字典或页面标题、描述后运行 `python3 scripts/build_site.py --sync` 并提交同步结果；CI 检查过期文案和元信息。普通预览仍不需要构建。

发布构建从真实页面与 Talks ID 生成 `sitemap.xml`，并在源码 `robots.txt` 规则后生成站点地图声明。站内切页同步完整元信息。`talk.html?id=...` 保留原地址，由运行时按实际 ID 设置 canonical、标题和摘要；它的详情和分享抓取仍需要支持 JavaScript 的客户端。无 ID 的 Talk 模板不列入站点地图。

中英文继续共用 URL，保留默认英文、已保存偏好及查询参数覆盖；没有独立静态语言页面，因此不声明独立语言版本的 hreflang。新增独立语言 URL 时再统一扩展 canonical 与站点地图。

## 双仓发布

Source 仓库存放网站源码。推送 Source 的 `main` 或在 `main` 手动运行工作流时，Actions 构建并验证 `_site/`，再用 GitHub App 安装令牌把产物同步到同一组织的独立 Published 仓库的 `main`。Published 根目录由工作流管理，陈旧文件会随同步移除。PR 只运行检查。

Published 的 [`build-info.json`](https://hai-hkust.github.io/build-info.json) 记录生成已发布版本的 Source 仓库、提交、Actions 运行和构建时间。相同产物的重跑沿用上一发布记录。

上线前由组织所有者准备仓库和权限：

1. 当前站点使用 `HAI-HKUST/HAI-HKUST.github.io` 的 Actions 部署。若要保留 `https://hai-hkust.github.io/`，切换时应由该组织同名 Pages 仓库担任 Published，并为 Source 确定独立仓库。先安排源码、历史和维护入口的迁移，再把生成产物指向 Published。
2. 初始化 Published 的 `main`，允许发布 App 推送，并将 Published 的 Pages 发布源设为 `Deploy from a branch → main → /(root)`。
3. 将拥有仓库 `Contents: Read and write` 权限的 GitHub App 安装到组织，并授权访问 Published。在 Source 的 Actions variables 设置 `PUBLISHED_REPOSITORY`（只有仓库名）和 `PUBLISH_APP_ID`，在 Actions secrets 设置 `PUBLISH_APP_PRIVATE_KEY`。
4. 首次发布后核对 Published 提交、Pages 部署和线上 `build-info.json` 中的 Source SHA。

## 更新 Talk 内容

编辑 `assets/js/talks-data.js`：

- `presenter`、`affiliation`、`bio`、`title`、`abstract`、`tags` 均可直接填写
- `video.driveUrl` 可填 Google Drive 分享链接或 file id
- `video.tencentUrl` 可填腾讯会议录制分享链接；请先核对内容，并测试站内播放与外部打开入口
- `cover` 可填本地横版讲座海报路径；没有海报时自动使用统一主题封面。个人照片 `photo` 在详情页的讲者简介旁按原比例显示；没有照片时不留占位。
- `status` 为 `past` 时出现在学术分享页的往期分享，为 `upcoming` 时出现在独立的近期活动页 `events.html`

Talks 卡片的封面和标题进入详情页；点击“回放”在当前页展开播放窗口，也可以通过窗口内的外部链接打开原始录播。“待回放”表示录播链接尚未补充。

独立页面地址形如 `talk.html?id=affordance-learning`。

Google Drive 视频需设置为「知道链接的任何人可查看」。

## 维护推荐资源

资源保留在 `links.html`，中英文名称和简介在 `assets/js/i18n.js`。继续使用静态卡片；新增资源时复制同类卡片，并添加对应的中英文翻译键，不需要修改渲染脚本。

按主要用途归类，同一资源只收录一次：

| 分类 | 收录范围 | 页面锚点 |
| --- | --- | --- |
| 学生必备 | 与本校学生具体学习、考试和办事需求直接相关的工具与入口，例如 ELPA 备考；不代表官方推荐或人人必用 | `links.html#student-essentials` |
| 学术与科研 | 论文阅读、会议投稿、研究检索等科研工具 | `links.html#academic-research` |
| 经验指南 | 学习、科研与校园生活的经验总结、手册和长篇指南 | `links.html#experience-guides` |

新增资源时：

1. 按主要用途放入现有分类，优先使用可直接使用的网站地址，核对站点名称、适用人群及功能描述。
2. 添加不重复的翻译键；新键使用可读名称，例如 `elpaTitle`、`elpaDesc`，已有键无需为了改名而迁移。
3. 外部链接使用 `target="_blank" rel="noopener noreferrer"`，保留域名和简短简介；准确注明非官方资源的性质。卡片统一使用文字，不添加装饰图标或单独维护各站 Logo。
4. 检查中英文、桌面和手机显示，以及链接能否访问。静态资源的缓存版本由发布构建统一生成，无须逐个维护。

同一资源有备用站点时，在原卡片底部并列显示主站和备用入口，不重复新增卡片。参考 ELPA 卡片的 `article` 结构和独立链接，避免在链接内嵌套链接；卡片空白处仍进入主站，备用入口单独点击。

不为单个新资源增设分类。只有出现现有分类无法覆盖的明确用途时再讨论新增分类，并同步更新 Banner 的分类跳转入口；资源维护时同步检查失效链接与过时说明。

资源区标题下的「通过 GitHub 推荐资源」链接打开本仓库的 GitHub 新建 Issue 页面，预填资源名称、链接、适用人群、使用心得及付费/注册要求；用户仍需登录并自行提交。维护者核对推荐后按上述规则收录，不自动发布。若仓库地址或 Issues 设置改变，同步更新此入口。

## 维护团队招募与成员

成员列表保存在 `team.html`，头像位于 `assets/images/team/`，双语文案在 `assets/js/i18n.js`。团队招募位于名单上方，联系入口沿用组织 GitHub 主页。初创团队与社区团队分组展示，统一使用 36px 圆形头像、姓名和学校身份；未提供照片时使用浅蓝底、深蓝字的姓名缩写，作为装饰由读屏忽略，不生成随机头像。只展示已确认的成员资料。

列表使用固定顺序，按可用宽度排列，姓名保持单行，双学位身份可使用两行小字，所有成员行高统一，不自动滚动，也没有详情弹窗或专用成员脚本。有已提供个人主页的成员使用普通外部链接，没有主页的成员为非交互内容。硕士、博士等身份使用共享翻译键，不显示研究方向或入学届次。新增社区成员时应单独列出，不改变初创团队的历史名单。

## 移动端显示规范

手机和平板在 `1050px` 及以下使用共享阅读尺度，集中维护在 `assets/css/site.css` 的 `Shared reading scale` 区块：区块标题 26–32px、卡片标题 20px、正文以 15px 和约 1.75 行高为主、卡片内边距 20px、功能图标 48px，按钮高度至少 44px。辅助标签与域名可使用较小字号，标题和正文不通过整体缩放来缩小。

新增卡片复用现有组件类；有特殊布局时只补充必要差异。检查 320px 手机、768px 平板和桌面宽度的中英文换行，避免固定卡片高度和大块装饰留白。

## 本地预览

请在网站目录下启动本地静态服务器，不要直接用 `file://`，也不要用 `https://`（`http.server` 只支持 HTTP）：

```bash
cd homepage/HAI-HKUST.github.io
python3 -m http.server 8080
```

浏览器打开 **http://127.0.0.1:8080/**（必须是 `http`，不能是 `https`）。

首次访问默认使用英文，之后保留用户的语言选择；`?lang=en` 或 `?lang=zh` 可覆盖已保存的偏好。

预览源码无需先构建。站内导航保留共享导航和页脚，切换正文并支持浏览器前进、后退；带查询参数的页面、Talk 详情和锚点继续使用原生链接。移动菜单支持 Esc、点击外部关闭，并在页面恢复时复位。
