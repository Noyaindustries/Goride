"use client";

import { useEffect, useState } from "react";
import { openHomeBannerEditor } from "@/lib/admin/home-banner-editor";
import {
  openPlatformSettingsEditor,
  type PlatformSettingsSection,
} from "@/lib/admin/platform-settings-editor";
import {
  scrollToSettingsSection,
  SETTINGS_FORM_SECTIONS,
  type SettingsSectionLink,
} from "./settings-sections";
import { HOME_BANNER_PLACEMENTS, type HomeBannerPlacement } from "@/lib/public/home-banners";

type SettingsSectionNavProps = {
  active: boolean;
};

export function SettingsSectionNav({ active }: SettingsSectionNavProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash || !SETTINGS_FORM_SECTIONS.some((s) => s.id === hash)) return;
    requestAnimationFrame(() => {
      if (hash.startsWith("settings-banner-")) {
        const placement = hash.replace("settings-banner-", "") as HomeBannerPlacement;
        if (HOME_BANNER_PLACEMENTS.includes(placement)) {
          scrollToSettingsSection("settings-home-banners");
          openHomeBannerEditor(placement);
          return;
        }
      }
      if (hash === "settings-identity" || hash === "settings-business") {
        scrollToSettingsSection("settings-platform");
        openPlatformSettingsEditor(hash.replace("settings-", "") as PlatformSettingsSection);
        return;
      }
      if (hash === "settings-platform") {
        scrollToSettingsSection("settings-platform");
        openPlatformSettingsEditor();
        return;
      }
      scrollToSettingsSection(hash);
    });
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const ids = SETTINGS_FORM_SECTIONS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el != null);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [active]);

  function handleClick(section: SettingsSectionLink) {
    setActiveId(section.id);
    if (section.id.startsWith("settings-banner-")) {
      const placement = section.id.replace("settings-banner-", "") as HomeBannerPlacement;
      if (HOME_BANNER_PLACEMENTS.includes(placement)) {
        scrollToSettingsSection("settings-home-banners");
        openHomeBannerEditor(placement);
        return;
      }
    }
    if (section.id === "settings-identity" || section.id === "settings-business") {
      scrollToSettingsSection("settings-platform");
      openPlatformSettingsEditor(section.id.replace("settings-", "") as PlatformSettingsSection);
      return;
    }
    if (section.id === "settings-platform") {
      scrollToSettingsSection("settings-platform");
      openPlatformSettingsEditor();
      return;
    }
    scrollToSettingsSection(section.id);
  }

  return (
    <nav className="card card-elevated admin-settings-nav" aria-label="Accès aux formulaires">
      <div className="card-header">
        <div>
          <span className="card-title">Formulaires</span>
          <span className="card-sub">Cliquez pour accéder directement à chaque section</span>
        </div>
      </div>
      <div className="admin-settings-nav-links">
        {SETTINGS_FORM_SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className={`admin-settings-nav-link${section.indent ? " admin-settings-nav-link--indent" : ""}${activeId === section.id ? " is-active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              handleClick(section);
            }}
          >
            <i className={`fas ${section.icon}`} aria-hidden />
            <span>{section.label}</span>
            <i className="fas fa-chevron-right admin-settings-nav-chevron" aria-hidden />
          </a>
        ))}
      </div>
    </nav>
  );
}
