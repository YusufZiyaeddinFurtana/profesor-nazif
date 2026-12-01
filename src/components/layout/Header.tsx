import { AuthNav } from "../../features/auth/components/AuthNav";
import { useEffect, useRef, useState } from "react";
import { useNavigation } from "../../app/Navigation";
import type { Program } from "../../features/catalog/types";
import { useLocale } from "../../i18n/LocaleProvider";
import { LanguageSwitcher } from "../../i18n/LanguageSwitcher";
import { achievementCopy } from "../../features/achievements/copy";
import { localizeCategory, localizeGroup } from "../../i18n/content/categories";
import { getProgramCategorySections } from "../../features/education/data/categories";
import { programs } from "../../features/catalog/types";
import { educationPath, tasksPath } from "../../app/routes";
import { Arrow } from "../ui/Arrow";
import { BrandLogo } from "../branding/BrandLogo";
import { ThemeToggle } from "../../theme/ThemeToggle";
export function Header() {
  const { locale, t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openProgram, setOpenProgram] = useState<Program | null>(null);
  const header = useRef<HTMLElement>(null);
  const { location } = useNavigation();
  const onTasksPage = location.pathname.split("/")[1] === "gorevler";
  useEffect(() => {
    setMenuOpen(false);
    setOpenProgram(null);
  }, [location.pathname, location.search, location.hash, locale]);
  useEffect(() => {
    function dismiss(event: Event) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      // Switching mobile triggers must not collapse the previous panel on
      // pointerdown: that would move the new trigger before its click lands.
      const dropdown =
        target instanceof Element ? target.closest(".nav-dropdown") : null;
      if (!dropdown || !header.current?.contains(dropdown))
        setOpenProgram(null);
      if (!header.current?.contains(target)) setMenuOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const trigger = header.current?.querySelector<HTMLButtonElement>(
        '[aria-expanded="true"].nav-dropdown-trigger',
      );
      if (trigger) trigger.focus();
      else if (header.current?.querySelector("nav.nav-open"))
        header.current
          .querySelector<HTMLButtonElement>(".menu-toggle")
          ?.focus();
      setOpenProgram(null);
      setMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <header className="site-header" id="top" ref={header}>
      <a className="brand" href="/" aria-label={t("homeLabel")}>
        <BrandLogo />
      </a>
      <button
        className="menu-toggle"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="main-nav"
        onClick={() => {
          setMenuOpen((v) => !v);
          setOpenProgram(null);
        }}
      >
        {t(menuOpen ? "close" : "menu")}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path
            d={menuOpen ? "m6 6 12 12M6 18 18 6" : "M4 6h16M4 12h16M4 18h16"}
          />
        </svg>
      </button>
      <nav
        id="main-nav"
        className={menuOpen ? "nav-open" : ""}
        aria-label={t("mainNav")}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) {
            setMenuOpen(false);
            setOpenProgram(null);
          }
        }}
      >
        <a href="/egitmenler">{t("instructors")}</a>
        {programs.map((program) => (
          <div
            className="nav-dropdown"
            key={program}
            data-dropdown-open={openProgram === program}
          >
            <button
              type="button"
              className="nav-dropdown-trigger"
              aria-expanded={openProgram === program}
              aria-controls={`nav-${program.toLowerCase()}`}
              onClick={() =>
                setOpenProgram((current) =>
                  current === program ? null : program,
                )
              }
            >
              {program}
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
            {openProgram === program && (
              <div
                className="dropdown-panel"
                id={`nav-${program.toLowerCase()}`}
              >
                {getProgramCategorySections(program).map(({ group, categories }) =>
                  group ? (
                    <div className="nav-category-group" key={group.id}>
                      <a
                        className="nav-category-heading"
                        href={educationPath(program, group.categorySlug)}
                      >
                        {localizeGroup(group, locale).title}
                      </a>
                      {categories.map((category) => (
                        <a href={educationPath(program, category.slug)} key={category.slug}>
                          {localizeCategory(category, locale).title}
                        </a>
                      ))}
                    </div>
                  ) : categories.map((category) => (
                    <a href={educationPath(program, category.slug)} key={category.slug}>
                      {localizeCategory(category, locale).title}
                    </a>
                  )),
                )}
              </div>
            )}
          </div>
        ))}
        <a
          className="achievement-nav-link"
          href={tasksPath()}
          aria-current={onTasksPage ? "page" : undefined}
        >
          {achievementCopy(locale).tasks}
        </a>
      </nav>
      <div className="header-preferences">
        <LanguageSwitcher />
        <ThemeToggle />
        <AuthNav />
      </div>
      <a className="header-cta" href="/ozel-ders">
        {t("requestLesson")}
        <Arrow diagonal />
      </a>
    </header>
  );
}
