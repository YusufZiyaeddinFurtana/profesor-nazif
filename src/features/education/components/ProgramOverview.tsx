import {
  localizeCategory,
  localizeGroup,
} from "../../../i18n/content/categories";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { Program } from "../../catalog/types";
import { useCatalog } from "../../catalog/CatalogProvider";
import {
  getProgramCategorySections,
  isPublishedLesson,
  lessonsInCategory,
} from "../data/categories";
import { educationPath } from "../../../app/routes";
import { Arrow } from "../../../components/ui/Arrow";

export function ProgramOverview({ program }: { program: Program }) {
  const { t } = useLocale();
  return (
    <article className="program-overview">
      <h1>{t("programCourses", { program })}</h1>
      <p className="education-lead">
        {t(
          program === "FRC"
            ? "frcDescription"
            : program === "FTC"
              ? "ftcDescription"
              : "fllDescription",
        )}
      </p>
      <CategoryDirectory program={program} />
    </article>
  );
}

export function CategoryDirectory({
  program,
  groupSlug,
}: {
  program: Program;
  groupSlug?: string;
}) {
  const { locale, t } = useLocale();
  const { lessons, status } = useCatalog();
  const publishedLessons = lessons.filter(isPublishedLesson);
  const sections = getProgramCategorySections(program).filter(
    ({ group }) => !groupSlug || group?.categorySlug === groupSlug,
  );

  return (
    <div className="program-directory">
      {sections.map(({ group, categories }) => {
        const showGroupHeading = group && !groupSlug;
        const CourseHeading = showGroupHeading ? "h3" : "h2";
        return (
          <div className="program-directory-group" key={group?.id ?? program}>
            {showGroupHeading && (
              <h2 className="program-directory-title">
                {localizeGroup(group, locale).title}
              </h2>
            )}
            {categories.map((category) => {
              const { title, description } = localizeCategory(category, locale);
              const pending =
                status === "ready" &&
                lessonsInCategory(publishedLessons, category).length === 0;
              return (
                <a
                  href={educationPath(program, category.slug)}
                  key={category.slug}
                >
                  <div>
                    <CourseHeading>{title}</CourseHeading>
                    <p>{description}</p>
                    {pending && <small>{t("lessonsPending")}</small>}
                  </div>
                  <Arrow diagonal />
                </a>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
