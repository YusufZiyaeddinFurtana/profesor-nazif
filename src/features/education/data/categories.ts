import type { Lesson, Program } from "../../catalog/types";
import type { CourseGroup, EducationCategory, FrcGroupSlug } from "../types";

const individualCourseLinks: CourseGroup[] = [
  {
    id: "ftc-mechanics",
    categorySlug: "mechanics",
    program: "FTC",
    title: "Mekanik",
    description:
      "Robotun gövdesi, hareket sistemi ve parçaların birlikte çalışma mantığı.",
  },
  {
    id: "ftc-electronics",
    categorySlug: "electronics",
    program: "FTC",
    title: "Elektronik",
    description:
      "Güç, bağlantılar ve sensörlerden gelen bilgiyi güvenle kullanma.",
  },
  {
    id: "ftc-programming",
    categorySlug: "programming",
    program: "FTC",
    title: "Yazılım",
    description:
      "FTC robotları için komutlar, sensörler ve otonom kontrol.",
  },
  {
    id: "ftc-business-management",
    categorySlug: "business-management",
    program: "FTC",
    title: "Business Management",
    description:
      "Kaynak geliştirme, takım sürekliliği, liderlik ve hikâyemizi anlatma.",
  },
  {
    id: "fll-robot",
    categorySlug: "robot-yapimi",
    program: "FLL",
    title: "Robot Yapımı",
    description: "Göreve uygun robot tasarlama, kurma ve iyileştirme adımları.",
  },
  {
    id: "fll-programlama",
    categorySlug: "programlama",
    program: "FLL",
    title: "Programlama",
    description:
      "Bloklarla komut verme, sensörleri kullanma ve görev akışları kurma.",
  },
  {
    id: "fll-ozdegerler",
    categorySlug: "ozdegerler",
    program: "FLL",
    title: "Özdeğerler",
    description: "Birlikte üretme, saygı ve öğrendiklerini paylaşma kültürü.",
  },
  {
    id: "fll-proje",
    categorySlug: "proje",
    program: "FLL",
    title: "Proje",
    description: "Bir problemi keşfetme, fikir geliştirme ve çözümü sunma.",
  },
  {
    id: "first-giris",
    categorySlug: "giris",
    program: "FIRST",
    title: "FIRST’e Giriş",
    description:
      "FRC, FTC ve FLL arasındaki farklar ve takımların paylaştığı değerler.",
  },
];

const frcGroups = [
  {
    id: "frc-engineering",
    categorySlug: "engineering",
    program: "FRC",
    title: "Eng",
    description: "Robot elektroniği, programlama ve mekanik tasarım.",
  },
  {
    id: "frc-business",
    categorySlug: "business-management",
    program: "FRC",
    title: "Business Management",
    description:
      "Takımın çalışmalarını paylaşma, kaynak geliştirme, topluma ulaşma ve takım bilgisini aktarma.",
  },
] satisfies (CourseGroup & { categorySlug: FrcGroupSlug })[];

export const courseGroups: CourseGroup[] = [
  ...frcGroups,
  ...individualCourseLinks,
];

const frcTopics: Omit<EducationCategory, "program">[] = [
  {
    slug: "electronics",
    title: "Elektronik",
    topic: "Electronics",
    group: "Elektronik",
    section: "engineering",
    description: "Kablolama, güç dağıtımı ve sensör bağlantıları.",
  },
  {
    slug: "programming",
    title: "Programming",
    topic: "Programming",
    group: "Yazılım",
    section: "engineering",
    description: "Robot kodu, kontrol akışı ve otonom davranışlar.",
  },
  {
    slug: "mechanics",
    title: "Mechanic",
    topic: "Mechanics",
    group: "Mekanik",
    section: "engineering",
    description: "Şasi, hareket ve mekanizma tasarımının temelleri.",
  },
  {
    slug: "media",
    title: "Media",
    topic: "Media",
    group: "Business Management",
    section: "business-management",
    description: "Takım çalışmalarını anlaşılır ve etkili biçimde paylaşma.",
  },
  {
    slug: "fundraising",
    title: "Fundraising",
    topic: "Fundraising",
    group: "Business Management",
    section: "business-management",
    description: "Kaynak arama ve destek ilişkilerini planlama.",
  },
  {
    slug: "outreach",
    title: "Outreach",
    topic: "Outreach",
    group: "Business Management",
    section: "business-management",
    description: "Topluluğun ihtiyaçlarını keşfetme ve etkinlik planlama.",
  },
  {
    slug: "sustainability",
    title: "SUS",
    topic: "Sustainability",
    group: "Business Management",
    section: "business-management",
    description: "Takım bilgisini ve işleyişini gelecek sezona taşıma.",
  },
];

const legacyFrcTopics = [
  {
    slug: "scouting",
    title: "Scouting",
    description: "Maçları gözlemleyip bilgiyi takım kararlarına dönüştürme.",
  },
  {
    slug: "leadership",
    title: "Leadership",
    description: "Görev paylaşımı, iletişim ve takım içi karar alma.",
  },
  {
    slug: "first",
    title: "FIRST",
    description: "FIRST kültürünü ve programın temel yaklaşımını tanıma.",
  },
];

/** Route slugs are stable identifiers; display names can change independently. */
export const frcCategories: EducationCategory[] = frcTopics.map((item) => ({
  ...item,
  program: "FRC",
}));

export const categories: EducationCategory[] = [
  ...frcCategories,
  ...individualCourseLinks.map((item) => ({
    slug: item.categorySlug,
    program: item.program,
    title: item.title,
    group: item.title,
    description: item.description,
  })),
];

const routableCategories: EducationCategory[] = [
  ...categories,
  ...legacyFrcTopics.map((item) => ({
    ...item,
    program: "FRC" as const,
    group: "Business Management",
    topic: item.title,
  })),
  ...frcGroups.map((group) => ({
    slug: group.categorySlug,
    program: group.program,
    title: group.title,
    group: group.title,
    description: group.description,
    isGroup: true as const,
  })),
];

type CategorySection = { group?: CourseGroup; categories: EducationCategory[] };

export function getProgramCategorySections(
  program: Program,
): CategorySection[] {
  if (program === "FRC") {
    return frcGroups.map((group) => ({
      group,
      categories: frcCategories.filter(
        (item) => item.section === group.categorySlug,
      ),
    }));
  }
  return [{ categories: categories.filter((item) => item.program === program) }];
}

export function findCategory(program: Program, slug: string) {
  return routableCategories.find(
    (item) => item.program === program && item.slug === slug,
  );
}
export function getCategoryForLesson(lesson: Lesson) {
  return (
    routableCategories.find(
      (item) => item.program === lesson.program && item.topic === lesson.topic,
    ) ??
    routableCategories.find(
      (item) =>
        item.program === lesson.program &&
        item.group === lesson.group &&
        !item.topic,
    )
  );
}

export function isPublishedLesson(lesson: Lesson) {
  return lesson.videoAvailable ?? Boolean(lesson.youtubeVideoId);
}
export function lessonsInCategory(
  lessons: Lesson[],
  category: EducationCategory,
) {
  return lessons.filter(
    (lesson) =>
      lesson.program === category.program &&
      (category.topic
        ? lesson.topic === category.topic
        : lesson.group === category.group),
  );
}
