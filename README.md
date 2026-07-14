# FastGPT Asana 插件

将 Asana 项目管理能力接入 FastGPT，支持项目、任务、评论和工作区成员查询，以及任务和项目写入。

## 能力

这是一个 `tool-suite`（工具集），包含：

- `listProjects` / `getProject` / `createProject`
- `listTasks` / `getTask` / `createTask` / `updateTask`
- `listStories`（读取任务评论和动态）/ `addComment`
- `listUsers`（查询工作区成员，用于选择负责人）
- `searchTasks`（按文本搜索工作区任务）

所有 GID 都是 Asana 的资源标识符。列表工具返回 `hasMore` 和 `nextPageOffset`，下一次请求可将 offset 传回。

## Secret

配置一个 FastGPT secret：

- `accessToken`：Asana Personal Access Token。建议只授予插件实际需要的最小权限；不要把 token 放进输入参数、README、测试或 Git 历史。

本插件调用 Asana REST API `https://app.asana.com/api/1.0`，使用 `Authorization: Bearer <token>`。本仓库没有真实 token，因此未执行真实 Asana 凭证集成测试。

## 本地开发

```bash
pnpm install
pnpm test
pnpm type-check
pnpm build
pnpm check
pnpm pack
```

`test` 使用 mock fetch 覆盖请求 URL、查询参数、请求体、Bearer 认证、响应解析、分页、API 错误、非法 JSON 和错误响应结构；不需要网络凭证。

CLI 验证也可以显式运行：

```bash
pnpm fastgpt-plugin build --entry . --output ./dist
pnpm fastgpt-plugin check --entry . --output ./dist
pnpm fastgpt-plugin pack --entry . --dist ./dist --output .
```
