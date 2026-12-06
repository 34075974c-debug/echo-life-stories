# 人生回响 Echo

让记忆被听见，让人生被看见。一个面向老年人的语音优先人生故事记录与分享应用，采用 Next.js App Router、TypeScript、Tailwind CSS、Supabase 与服务端 AI API。

## 本地运行

1. 使用 Node.js 20 或更新版本，并安装 pnpm。
2. 安装依赖：`pnpm install`
3. 复制 `.env.example` 为 `.env.local`，填入 Supabase 与 AI 配置。
4. 启动开发服务：`pnpm dev`
5. 在浏览器打开 `http://localhost:3000`。

Supabase 环境由 v0 连接时自动注入；无需把密钥粘贴到浏览器代码。项目会话使用现有数据库 Schema，不会在启动时运行建表或 RLS 迁移。

## 环境配置

- `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`：浏览器认证与 RLS 保护下的数据访问。
- `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL`：v0 开发预览的认证回调代理地址。
- `SUPABASE_URL`、`SUPABASE_SECRET_KEY`：仅服务端分享页读取已授权内容；严禁使用 `NEXT_PUBLIC_` 前缀或在客户端导入该服务。
- `AI_API_BASE_URL`、`AI_API_KEY`、`AI_MODEL`：服务端 OpenAI-compatible Chat Completions 配置。缺少配置时，对话和故事整理会显示演示模式，不伪装为真实 AI。
- `STT_API_BASE_URL`、`STT_API_KEY`、`STT_MODEL`：可选语音转文字配置，服务端请求 `${STT_API_BASE_URL}/audio/transcriptions`。未配置时，录音可以完成，但会明确提示没有生成识别文本。

## 主要路由

- `/` 产品介绍
- `/login` 邮箱注册、登录和明确标注的分角色演示体验
- `/elder` 老人首页；手机端提供固定四项导航
- `/conversation/[id]` 文字/录音输入、陪伴式回应、设备语音朗读、结束后整理故事
- `/stories` 故事集；`/stories/[id]/edit` 编辑与本人确认；`/stories/[id]` 详情、媒体和授权
- `/book` 仅使用已确认故事构建、预览并打印故事书
- `/profile` 字体、声音、隐私、家庭成员与个人资料入口
- `/family` 仅显示 RLS 允许读取的已授权故事；`/admin` 为不展示私人正文的服务台
- `/share/[token]` 仅解析有效、未撤销且未过期的链接分享；音频通过短时签名 URL 提供

## 安全说明

私人数据查询通过当前 Supabase 用户会话执行，并继续依赖数据库 RLS。分享创建和撤销只允许故事所有者操作；公开分享页只返回本人确认、权限为 `link` 且仍有效的故事。Supabase secret key 只在 `lib/supabase/share-admin.ts` 的服务端模块使用，不发送给浏览器。数据库表结构与权限策略不由应用启动脚本修改。

当前演示模式使用 `sessionStorage` 保留本次会话的演示故事；不代表已保存至 Supabase。照片与声音的真实上传使用私有 Storage bucket `echo-private`，签名地址短时有效。家庭关系邀请及其授权管理仍是预留功能。
