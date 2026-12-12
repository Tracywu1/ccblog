# Tracy 的技术星球 (`ccblog`)

[![Deploy Hugo to GitHub Pages](https://github.com/Tracywu1/ccblog/actions/workflows/hugo.yml/badge.svg)](https://github.com/Tracywu1/ccblog/actions/workflows/hugo.yml)

个人技术博客，聚焦 **云原生、Kubernetes 与容器技术** 学习笔记。

- **在线访问**：https://tracywu1.github.io/ccblog/
- **分类归档**：https://tracywu1.github.io/ccblog/archives/
- **全部标签**：https://tracywu1.github.io/ccblog/tags/

---

## 核心特性

- 基于 **Hugo** + 自研主题 `themes/tracy-blog`（Tailwind CSS + Typora/GitHub Markdown 风格）
- **深色 / 浅色模式**一键切换，自动记忆偏好并防切页闪白
- **多级专题导航**（桌面端悬浮菜单 + 移动端折叠抽屉）
- **本地全站搜索**（基于 `Fuse.js` + `index.json`）
- **增强阅读体验**：大纲滚动高亮（ScrollSpy）、移动端目录抽屉、代码块语言标签与一键复制、Mermaid 流程图与正文图片点击放大预览、面包屑、上下篇与回到顶部
- **评论系统**：接入基于 GitHub Discussions 的 **Giscus**，支持深浅色主题实时联动
- **自动部署**：推送 `main` 分支自动通过 GitHub Actions 构建并发布至 GitHub Pages

---

## 内容目录

- `content/posts/容器/`：容器核心基础、进程、内存、存储、网络、安全、Overlay vs Overlay2
- `content/posts/k8s/基础/`：入门、Pod 与资源、配置与安全、网络（Service / Ingress / CoreDNS / LocalDNS）、调度与驱逐
- `content/posts/k8s/进阶/`：控制器与扩展（CRD / Operator / Webhook）、存储、Helm、日志（EFK / Kafka / Loki）、监控（Prometheus / Operator / Alertmanager / Grafana）、集群运维

---

## 本地运行与写作

### 本地预览

```bash
# 安装 Hugo Extended (0.156.0+) 后运行
hugo server -D
```

### 新建文章示例

在 `content/posts/` 对应分类目录下创建 `.md` 文件，顶部添加 Front Matter：

```yaml
---
title: "文章标题"
draft: false
tags: ["k8s", "进阶", "监控"]
---
```

推送到 `main` 分支后，GitHub Actions 会自动完成构建和部署。
