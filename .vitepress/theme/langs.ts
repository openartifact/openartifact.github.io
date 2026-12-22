// SPDX-FileCopyrightText: The OpenArtifact Authors
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Replaces the default theme's composables/langs (aliased in config.ts): the
// same language menu, except that a page the other language does not have
// links that language's home instead of a missing page.
import { computed } from 'vue'
import { useData } from 'vitepress'

export function useLangs({ correspondingLink = false } = {}) {
  const { site, localeIndex, page, theme, hash } = useData()
  const pages = computed(() => new Set<string>((theme.value as { pages?: string[] }).pages ?? []))

  const currentLang = computed(() => ({
    label: site.value.locales[localeIndex.value]?.label,
    link: site.value.locales[localeIndex.value]?.link || (localeIndex.value === 'root' ? '/' : `/${localeIndex.value}/`),
  }))

  const localeLinks = computed(() =>
    Object.entries(site.value.locales).flatMap(([key, value]) => {
      if (currentLang.value.label === value.label) return []

      const home = value.link || (key === 'root' ? '/' : `/${key}/`)
      const rel = page.value.relativePath.slice(currentLang.value.link.length - 1)
      const target = home.replace(/^\//, '') + rel
      if (!(theme.value.i18nRouting !== false && correspondingLink) || !pages.value.has(target)) {
        return { text: value.label, link: home }
      }

      const path = rel.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, site.value.cleanUrls ? '' : '.html')
      return { text: value.label, link: home.replace(/\/$/, '') + '/' + path + hash.value }
    }),
  )

  return { localeLinks, currentLang }
}
