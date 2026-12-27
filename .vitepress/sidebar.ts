// SPDX-FileCopyrightText: The OpenArtifact Authors
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import type { DefaultTheme } from 'vitepress'

type Entry = [text: string, page: string]

// Navigation over the docs tree: the order and the labels. Pages are listed by
// their path under docs/ (README.md is the directory index). A page that does
// not exist in the checked-out version is skipped, so old releases build with
// the same sidebar. A page that exists but is not listed here is appended to the
// group of its directory (see `unlistedPages`), so no page is ever unreachable;
// scripts/sidebar.test.ts makes CI ask for a proper place and label.
//
// The Chinese tree (docs/zh) mirrors the English one page for page and gets a
// sidebar of its own under /zh/: the same groups in the same order, titled with
// `zh`, each page labelled from `zhLabels`.
const groups: { text: string; zh: string; dir: string; open?: boolean; items: Entry[] }[] = [
  {
    text: 'Getting started',
    zh: '入门',
    dir: 'getting-started',
    open: true,
    items: [
      ['Overview', 'README'],
      ['Installation', 'getting-started/installation'],
      ['Your first repository', 'getting-started/first-repository'],
      ['Configuration', 'getting-started/configuration'],
      ['Web UI', 'getting-started/web-ui'],
      ['Language', 'getting-started/language'],
      ['Upgrading', 'getting-started/upgrading'],
    ],
  },
  {
    text: 'Formats',
    zh: '格式',
    dir: 'formats',
    items: [
      ['Format matrix', 'formats/README'],
      ['Client setup', 'formats/client-setup'],
      ['Alpine (apk)', 'formats/apk'],
      ['Ansible', 'formats/ansible'],
      ['Arch Linux (pacman)', 'formats/pacman'],
      ['Cargo', 'formats/cargo'],
      ['Composer', 'formats/composer'],
      ['Conan', 'formats/conan'],
      ['Conda', 'formats/conda'],
      ['Debian', 'formats/debian'],
      ['Docker / OCI', 'formats/docker'],
      ['Go', 'formats/go'],
      ['Helm', 'formats/helm'],
      ['Hugging Face', 'formats/huggingface'],
      ['Ivy and sbt', 'formats/ivy-sbt'],
      ['Maven', 'formats/maven'],
      ['Nix', 'formats/nix'],
      ['npm', 'formats/npm'],
      ['NuGet', 'formats/nuget'],
      ['PyPI', 'formats/pypi'],
      ['Raw', 'formats/raw'],
      ['RPM', 'formats/rpm'],
      ['RubyGems', 'formats/rubygems'],
      ['CocoaPods', 'formats/cocoapods'],
      ['CRAN (R)', 'formats/cran'],
      ['Eclipse p2', 'formats/p2'],
      ['Git LFS', 'formats/gitlfs'],
      ['Pub', 'formats/pub'],
      ['Swift', 'formats/swift'],
      ['Terraform / OpenTofu', 'formats/terraform'],
      ['Void Linux (xbps)', 'formats/xbps'],
    ],
  },
  {
    text: 'Repositories',
    zh: '仓库',
    dir: 'repositories',
    items: [
      ['Hosted, proxy and group', 'repositories/hosted-proxy-group'],
      ['Cleanup and quotas', 'repositories/cleanup-and-quotas'],
      ['Trash', 'operations/trash'],
      ['Properties', 'repositories/properties'],
      ['Release bundles', 'repositories/release-bundles'],
      ['Copy and move', 'repositories/copy-and-move'],
    ],
  },
  {
    text: 'Security',
    zh: '安全',
    dir: 'security',
    items: [
      ['Authentication', 'security/authentication'],
      ['Single sign-on', 'security/sso'],
      ['RBAC', 'security/rbac'],
      ['Projects', 'security/projects'],
      ['Scanning', 'security/scanning'],
      ['Scanner setup', 'security/scanner-setup'],
      ['Local OSV mirror', 'security/osv-mirror'],
      ['Security findings', 'security/findings'],
      ['KEV and EPSS signals', 'security/exploit-signals'],
      ['SBOM and VEX', 'security/sbom'],
      ['Vendor VEX feeds', 'security/vex-feeds'],
      ['Dependency-Track', 'security/dependency-track'],
      ['License metadata', 'security/licenses'],
      ['Signing', 'security/signing'],
      ['Image attestations', 'security/attestations'],
      ['Threat model', 'security/threat-model'],
    ],
  },
  {
    text: 'Operations',
    zh: '运维',
    dir: 'operations',
    items: [
      ['Storage', 'operations/storage'],
      ['Storage tiers', 'operations/storage-tiering'],
      ['GitHub Actions cache', 'operations/github-actions-cache'],
      ['Blob replication', 'operations/replication'],
      ['Scaling and roles', 'operations/scaling'],
      ['Backup', 'operations/backup'],
      ['Federation', 'operations/federation'],
      ['Disaster recovery', 'operations/disaster-recovery'],
      ['PostgreSQL PITR', 'operations/postgres-pitr'],
      ['Rebuild from storage', 'operations/rebuild-from-storage'],
      ['Monitoring', 'operations/monitoring'],
      ['Webhooks', 'operations/webhooks'],
      ['Audit log retention', 'operations/audit-retention'],
      ['Branding', 'operations/branding'],
      ['Performance', 'operations/performance'],
    ],
  },
  {
    text: 'Integrations',
    zh: '集成',
    dir: 'integrations',
    items: [
      ['CLI', 'integrations/cli'],
      ['CI integration', 'integrations/ci'],
      ['Tekton catalog', 'integrations/tekton'],
      ['Konflux', 'integrations/konflux'],
      ['Konflux image-controller', 'integrations/konflux-image-controller'],
      ['Issue trackers', 'integrations/issue-trackers'],
      ['Declarative configuration', 'integrations/declarative'],
      ['MCP server', 'integrations/mcp'],
      ['REST API', 'integrations/api'],
      ['AI analysis', 'integrations/ai-analysis'],
      ['yap', 'integrations/yap'],
    ],
  },
  {
    text: 'Reference',
    zh: '参考',
    dir: 'reference',
    items: [
      ['Overview', 'reference/README'],
      ['Configuration keys', 'reference/config'],
      ['Metrics', 'reference/metrics'],
      ['CLI commands', 'reference/cli'],
      ['REST API', 'reference/api/README'],
    ],
  },
  {
    text: 'Design',
    zh: '设计',
    dir: 'design',
    items: [
      ['Federated repositories', 'design/federation'],
      ['Format plugins', 'design/format-plugins'],
    ],
  },
  {
    text: 'Migration',
    zh: '迁移',
    dir: 'migration',
    items: [
      ['From Nexus / Artifactory', 'migration/nexus-artifactory'],
      ['From an older OpenArtifact', 'migration/openartifact'],
      ['From Harbor', 'migration/harbor'],
    ],
  },
  {
    text: 'Development',
    zh: '开发',
    dir: 'development',
    items: [
      ['Development guide', 'development/README'],
      ['Dev container', 'development/devcontainer'],
      ['Architecture', 'development/architecture'],
      ['Adding a format', 'development/adding-a-format'],
      ['Testing', 'development/testing'],
      ['Fuzzing', 'development/fuzzing'],
      ['CI and releases', 'development/ci-and-releases'],
      ['Translations', 'development/translations'],
      ['Documentation style', 'development/docs-style'],
      // Only the Chinese tree has it: the conventions of the translation itself.
      ['Translating the docs', 'TRANSLATING'],
    ],
  },
]

/** Sidebar label of each page of docs/zh, keyed by its path under docs/zh (the page it translates). */
const zhLabels: Record<string, string> = {
  README: '概览',
  TRANSLATING: '翻译约定',
  'design/federation': '联邦仓库',
  'design/format-plugins': '格式插件',
  'formats/README': '格式矩阵',
  'formats/ansible': 'Ansible',
  'formats/apk': 'Alpine (apk)',
  'formats/cargo': 'Cargo',
  'formats/client-setup': '客户端设置',
  'formats/cocoapods': 'CocoaPods',
  'formats/composer': 'Composer',
  'formats/conan': 'Conan',
  'formats/conda': 'Conda',
  'formats/cran': 'CRAN (R)',
  'formats/debian': 'Debian',
  'formats/docker': 'Docker / OCI',
  'formats/gitlfs': 'Git LFS',
  'formats/go': 'Go',
  'formats/helm': 'Helm',
  'formats/huggingface': 'Hugging Face',
  'formats/ivy-sbt': 'Ivy and sbt',
  'formats/maven': 'Maven',
  'formats/nix': 'Nix',
  'formats/npm': 'npm',
  'formats/nuget': 'NuGet',
  'formats/p2': 'Eclipse p2',
  'formats/pacman': 'Arch Linux (pacman)',
  'formats/pub': 'Pub',
  'formats/pypi': 'PyPI',
  'formats/raw': 'Raw',
  'formats/rpm': 'RPM',
  'formats/rubygems': 'RubyGems',
  'formats/swift': 'Swift',
  'formats/terraform': 'Terraform / OpenTofu',
  'formats/xbps': 'Void Linux (xbps)',
  'getting-started/configuration': '配置',
  'getting-started/first-repository': '第一个仓库',
  'getting-started/installation': '安装',
  'getting-started/language': '语言',
  'getting-started/upgrading': '升级',
  'getting-started/web-ui': 'Web UI',
  'integrations/ai-analysis': 'AI 分析',
  'integrations/api': 'REST API',
  'integrations/ci': 'CI 集成',
  'integrations/cli': 'CLI',
  'integrations/declarative': '声明式配置',
  'integrations/konflux': 'Konflux',
  'integrations/konflux-image-controller': 'Konflux image-controller',
  'integrations/mcp': 'MCP 服务器',
  'integrations/tekton': 'Tekton catalog',
  'integrations/yap': 'yap',
  'migration/nexus-artifactory': '从 Nexus / Artifactory 迁移',
  'migration/openartifact': '从 OpenArtifact 0.14 升级',
  'migration/harbor': '从 Harbor 迁移',
  'operations/audit-retention': '审计日志保留期',
  'operations/backup': '备份',
  'operations/branding': '白标品牌',
  'operations/disaster-recovery': '灾难恢复',
  'operations/federation': '联邦',
  'operations/github-actions-cache': 'GitHub Actions 缓存',
  'operations/monitoring': '监控',
  'operations/performance': '性能',
  'operations/postgres-pitr': 'PostgreSQL 时间点恢复',
  'operations/rebuild-from-storage': '从存储重建',
  'operations/replication': 'Blob 复制',
  'operations/scaling': '扩缩容与角色',
  'operations/storage': '存储',
  'operations/storage-tiering': '存储分层',
  'operations/trash': '回收站',
  'operations/webhooks': 'Webhook',
  'repositories/cleanup-and-quotas': '清理与配额',
  'repositories/copy-and-move': '复制与移动',
  'repositories/hosted-proxy-group': '托管、代理与聚合',
  'repositories/properties': '属性',
  'repositories/release-bundles': '发布捆绑包',
  'security/attestations': '镜像证明',
  'security/authentication': '认证',
  'security/dependency-track': 'Dependency-Track',
  'security/exploit-signals': '在野利用信号',
  'security/findings': '安全问题汇总',
  'security/licenses': '许可证元数据',
  'security/osv-mirror': 'OSV 镜像',
  'security/projects': '项目',
  'security/rbac': 'RBAC',
  'security/sbom': 'SBOM 与 VEX',
  'security/scanner-setup': '扫描器安装',
  'security/scanning': '扫描',
  'security/signing': '签名',
  'security/sso': '单点登录',
  'security/threat-model': '威胁模型',
  'security/vex-feeds': '厂商 VEX 数据源',
}

/** Directory of the Chinese tree under docs/, and the URL prefix of its pages. */
export const zhDir = 'zh'

/** The URL a docs page is served at (README.md becomes the directory index). */
export function pageLink(page: string): string {
  if (page === 'README') return '/'
  return `/${page.replace(/\/?README$/, '/')}`
}

/** First `# ` heading of a markdown file, or the file name. */
function title(file: string, fallback: string): string {
  const m = /^# (.+)$/m.exec(readFileSync(file, 'utf8'))
  return m ? m[1].trim() : fallback
}

/** One entry per generated REST API page (tags and schemas), under the API index. */
function apiPages(docsDir: string): DefaultTheme.SidebarItem[] {
  const dir = join(docsDir, 'reference', 'api')
  if (!existsSync(dir)) return []

  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => {
      const slug = f.replace(/\.md$/, '')
      return { text: title(join(dir, f), slug), link: `/reference/api/${slug}` }
    })
}

/** Every docs page as its path under docs/ without `.md`, except the generated REST API pages. */
export function docsPages(docsDir: string): string[] {
  const out: string[] = []
  const walk = (rel: string): void => {
    for (const e of readdirSync(join(docsDir, rel), { withFileTypes: true })) {
      const path = posix.join(rel, e.name)
      if (e.isDirectory()) {
        if (path !== 'reference/api' && path !== 'assets') walk(path)
      } else if (e.name.endsWith('.md')) out.push(path.slice(0, -'.md'.length))
    }
  }
  walk('')
  return out.sort()
}

/**
 * Every page of the site as VitePress names it (`page.relativePath`: README.md
 * rewritten to index.md), so the language menu can tell whether the other
 * language has the page.
 */
export function sitePages(docsDir: string): string[] {
  const out: string[] = []
  const walk = (rel: string): void => {
    for (const e of readdirSync(join(docsDir, rel), { withFileTypes: true })) {
      const path = posix.join(rel, e.name)
      if (e.isDirectory()) {
        if (path !== 'assets') walk(path)
      } else if (e.name.endsWith('.md')) out.push(path.replace(/(^|\/)README\.md$/, '$1index.md'))
    }
  }
  walk('')
  return out.sort()
}

/** Whether the checkout has the Chinese tree (releases before it do not). */
export function hasZh(docsDir: string): boolean {
  return existsSync(join(docsDir, zhDir, 'README.md'))
}

/**
 * Pages that exist in the checkout but have no entry in `groups`; a page of
 * docs/zh also needs its label in `zhLabels`.
 */
export function unlistedPages(docsDir: string): string[] {
  const listed = new Set(groups.flatMap((g) => g.items.map(([, page]) => page)))
  return docsPages(docsDir).filter((p) => {
    if (!p.startsWith(`${zhDir}/`)) return !listed.has(p)
    const page = p.slice(zhDir.length + 1)
    return !listed.has(page) || !(page in zhLabels)
  })
}

/** Group an unlisted page falls into: the group of its directory, a new one for a new directory. */
function groupOf(page: string): { text: string; zh: string; dir: string } {
  const dir = page.includes('/') ? page.slice(0, page.indexOf('/')) : 'getting-started'
  const name = dir.charAt(0).toUpperCase() + dir.slice(1).replace(/-/g, ' ')
  return groups.find((g) => g.dir === dir) ?? { text: name, zh: name, dir }
}

/**
 * The sidebar of one language: the English pages (prefix '') or the pages of
 * one translated tree (prefix 'zh/'), all paths under docs/.
 */
function languageSidebar(docsDir: string, prefix: string): DefaultTheme.SidebarItem[] {
  const zh = prefix !== ''
  const sections = new Map<string, { open: boolean; items: DefaultTheme.SidebarItem[] }>()

  for (const g of groups) {
    const items: DefaultTheme.SidebarItem[] = g.items
      .filter(([, page]) => existsSync(join(docsDir, `${prefix}${page}.md`)))
      .map(([text, page]) => ({ text: zh ? (zhLabels[page] ?? text) : text, link: pageLink(`${prefix}${page}`) }))

    if (!zh && g.dir === 'reference') {
      const api = apiPages(docsDir)
      const idx = items.findIndex((i) => i.link === '/reference/api/')
      if (idx >= 0 && api.length > 0) {
        items[idx] = { text: 'REST API', link: '/reference/api/', collapsed: true, items: api }
      }
    }
    sections.set(zh ? g.zh : g.text, { open: g.open ?? false, items })
  }

  // Pages nobody has placed yet still show up, under the group of their directory.
  for (const p of unlistedPages(docsDir)) {
    if (p.startsWith(`${zhDir}/`) !== zh) continue
    const page = p.slice(prefix.length)
    const g = groupOf(page)
    const key = zh ? g.zh : g.text
    const section = sections.get(key) ?? { open: false, items: [] }
    section.items.push({ text: title(join(docsDir, `${p}.md`), page), link: pageLink(p) })
    sections.set(key, section)
  }

  return [...sections]
    .filter(([, s]) => s.items.length > 0)
    .map(([text, s]) => ({ text, collapsed: !s.open, items: s.items }))
}

/** The English sidebar, and the Chinese one under /zh/ when the checkout has the Chinese tree. */
export function buildSidebar(docsDir: string): DefaultTheme.SidebarMulti {
  const en = languageSidebar(docsDir, '')
  if (!hasZh(docsDir)) return { '/': en }
  return { [`/${zhDir}/`]: languageSidebar(docsDir, `${zhDir}/`), '/': en }
}
