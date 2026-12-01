import { programs } from "../../catalog/types";
import { LessonStatusIcon } from "./LessonStatusIcon";
import {
  localizeCategory,
  localizeGroup,
} from "../../../i18n/content/categories";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { CatalogState } from "../../catalog/CatalogProvider";
import { useNavigation } from "../../../app/Navigation";
import { educationPath } from "../../../app/routes";
import type { Lesson, Program } from "../../catalog/types";
import type { EducationCategory } from "../types";
import { getProgramCategorySections, isPublishedLesson } from "../data/categories";
import { useLearning } from "../../learning/LearningProvider";
import { lessonState } from "../../learning/types";

export function EducationSidebar({
  program,
  category,
  lessons,
  activeLessonId,
  status,
}: {
  program: Program;
  category?: EducationCategory;
  lessons: Lesson[];
  activeLessonId?: string;
  status: CatalogState;
}) {
  const { locale, t } = useLocale();
  const { navigate } = useNavigation();
  const learning = useLearning();
  const sections = getProgramCategorySections(program).map(
    ({ group, categories }) => ({
      group: group ? localizeGroup(group, locale) : undefined,
      categories: categories.map((item) => localizeCategory(item, locale)),
    }),
  );
  const selectedSlug =
    sections
      .flatMap(({ categories }) => categories)
      .find((item) => item.slug === category?.slug)?.slug ?? "";
  return (
    <aside className="education-sidebar" aria-label={t("educationNav")}>
      <nav className="education-programs" aria-label={t("programSelect")}>
        {programs.map((item) => (
          <a
            href={educationPath(item)}
            key={item}
            aria-current={program === item ? "page" : undefined}
          >
            {item}
          </a>
        ))}
      </nav>
      <label className="category-select">
        <span>{t("field")}</span>
        <select
          value={selectedSlug}
          onChange={(event) =>
            navigate(educationPath(program, event.target.value || undefined))
          }
        >
          <option value="">{t("allFields", { program })}</option>
          {sections.map(({ group, categories }) => {
            const options = categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ));
            return group ? (
              <optgroup key={group.id} label={group.title}>
                {options}
              </optgroup>
            ) : options;
          })}
        </select>
      </label>
      {category && (!category.isGroup || activeLessonId) ? (
        <>
          {(lessons.length > 0 || activeLessonId) && (
            <a
              className="sidebar-overview"
              href={educationPath(program, category.slug)}
              aria-current={!activeLessonId ? "page" : undefined}
            >
              {t("aboutCategory", { category: category.title })}
            </a>
          )}
          {status !== "ready" ? (
            <p className="sidebar-empty">
              {t(
                status === "loading" ? "lessonListLoading" : "lessonListError",
              )}
            </p>
          ) : lessons.length > 0 ? (
            <nav aria-label={t("lessonMenu")}>
              <h2 className="sidebar-title">
                {t("lessons")} <span>{lessons.length}</span>
              </h2>
              <ol className="sidebar-lessons">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id}>
                    <a
                      href={educationPath(program, category.slug, lesson.id)}
                      aria-current={
                        activeLessonId === lesson.id ? "page" : undefined
                      }
                    >
                      <span className="sidebar-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>
                        {lesson.title}
                        <small>
                          {t(
                            isPublishedLesson(lesson) ||
                              learning.materials.some(
                                (m) => m.lesson_id === lesson.id,
                              )
                              ? "videoLesson"
                              : "contentPending",
                          )}
                        </small>
                      </span>
                      <span
                        className="sidebar-progress-state"
                        aria-label={t(
                          learning.status === "loading"
                            ? "progressLoading"
                            : learning.status === "error"
                              ? "progressLoadError"
                              : lessonState(
                                    learning.progress.find(
                                      (p) => p.lesson_id === lesson.id,
                                    ),
                                  ) === "completed"
                                ? "lessonCompleted"
                                : lessonState(
                                      learning.progress.find(
                                        (p) => p.lesson_id === lesson.id,
                                      ),
                                    ) === "in-progress"
                                  ? "lessonInProgress"
                                  : "lessonNotStarted",
                        )}
                      >
                        <LessonStatusIcon
                          state={lessonState(
                            learning.progress.find(
                              (p) => p.lesson_id === lesson.id,
                            ),
                          )}
                        />
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
        </>
      ) : (
        <nav
          className="sidebar-categories"
          aria-label={t("programFields", { program })}
        >
          {sections.map(({ group, categories }) => {
            const links = categories.map((item) => (
              <a href={educationPath(program, item.slug)} key={item.slug}>
                {item.title}
              </a>
            ));
            return group ? (
              <div className="sidebar-category-group" key={group.id}>
                <h2>{group.title}</h2>
                {links}
              </div>
            ) : links;
          })}
        </nav>
      )}
    </aside>
  );
}
