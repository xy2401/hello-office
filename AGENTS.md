# Repository Guidelines

## 改名、迁移和清理

- 不保留向后兼容。更换路径、名称、参数、接口或数据格式时，直接采用新约定，在同一次变更中更新所有受影响的调用方、文档、导航、配置、脚本和测试。
- 移除仅为旧版本保留的跳转页、旧锚点、别名、参数映射、双格式读写和回退分支。跨项目变更同步更新使用方，验证新入口和调用链，并检查是否仍有旧引用。
- 清理兼容代码时保护用户数据和原始采集证据。

## Structure

This is a standalone Chinese VitePress handbook for everyday office work. Pages live in `docs/`, components and pure ESM helpers in `docs/.vitepress/theme/`, downloadable practice materials in `docs/public/templates/`, and task instructions in `demos/`. There is no dependency on sibling projects at build time.

## Development

Use Node.js 22.16+ and PowerShell 7. `npm run docs:dev` uses port 24046. `npm run check:content` checks pages and navigation without installing packages. `npm run test:office` tests the budget and export helpers. `DOCS_BASE` supports deployment below a path prefix.

## Content and UI

Preserve Chinese explanations, lowercase routes, two-space indentation, and PascalCase Vue filenames. Teach concrete tasks and deliverables. Distinguish Microsoft 365, perpetual editions, web, Windows and macOS when feature availability differs; cite official sources for version claims. Do not imply that the playground runs Office engines or exports native Office documents. CSV is practice data, not a workbook.

Keep the public template copies in this repository aligned with the shared design baseline and import the baseline before brand CSS. Document development and deployment from this repository's own root. Use `withBase` for component links to local pages and downloads. Keep forms labeled, errors readable, and local-storage failures recoverable.

## Permissions and Validation

Use existing environments and the smallest checks relevant to the change. Before full builds/testing, multi-browser/OS checks, isolated environments, substantial downloads or workloads, remote pushes/publication, PRs, deployments or Actions dispatch, explain cost and remote effects and wait for explicit user permission. Silence is not approval. Existing session authorization covers only its specified scope. Preserve unrelated working-tree changes and report unverified behavior.
