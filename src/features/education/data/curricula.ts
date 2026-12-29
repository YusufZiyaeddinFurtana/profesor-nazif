import type { Locale } from "../../../i18n/types";
export type Curriculum = {
  outcomes: string[];
  application: string;
  reviewed: boolean;
};
/** Stable key: FRC/programming. Add approved curricula and mark reviewed:true after content review. */
export const curricula: Record<
  string,
  Partial<Record<Locale, Curriculum>>
> = {
  "FRC/programming": {
    tr: {
      outcomes: [
        "VS Code, Git/GitHub ve temiz kod temelleriyle çalışma ortamını kurma",
        "Koşullar, döngüler, diziler, fonksiyonlar ve String metotlarıyla Java kodu yazma",
        "Nesne Yönelimli Programlama (class, object, constructor, metot) ilkelerini uygulama",
        "WPILib kurulumu, Command-based/TimedRobot ayrımı, Subsystem, motor kontrolü ve temel Command yapıları oluşturma",
      ],
      application:
        "Takımın robot deposunda bir alt sistem (Subsystem), motor kontrolü ve temel Command sınıfını Command-based yapıda oluşturup GitHub’a gönder.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Set up VS Code, Git/GitHub, and clean-code foundations for robot development",
        "Write Java code using conditionals, loops, arrays, functions, and String methods",
        "Apply Object-Oriented Programming principles (classes, objects, constructors, and methods)",
        "Configure WPILib, distinguish Command-based from TimedRobot, and build subsystems, motor control, and basic commands",
      ],
      application:
        "Create a Command-based subsystem, motor control setup, and basic command class in your team’s robot repository and push it to GitHub.",
      reviewed: false,
    },
  },
  "FRC/mechanics": {
    tr: {
      outcomes: [
        "FRC mekanik montaj süreçlerini, el aletlerini ve pnömatik sistemleri tanıma",
        "Güç aktarımı, bağlantı elemanları, sarf malzemeleri ve üretim tezgahlarını seçme",
        "Şasi türlerini (Tank, Swerve, Mecanum vb.) ve robot mekanizmalarını (intake, shooter, elevator, climber) karşılaştırma",
        "Onshape ile 2D/3D parça tasarımı, montaj, MKCAD/FeatureScripts kullanımı ve tork-hız hesaplamaları yapma",
      ],
      application:
        "Takımın sezon görevi için şasi ve mekanizma gereksinimlerini çıkarıp Onshape üzerinde temel bir alt montaj ve güç aktarım hesabı hazırla.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Understand FRC mechanical assembly workflows, hand tools, and pneumatic systems",
        "Select power transmission components, fasteners, consumables, and fabrication machines",
        "Compare drivetrain types (Tank, Swerve, Mecanum, etc.) and robot mechanisms (intake, shooter, elevator, climber)",
        "Design 2D/3D parts and assemblies in Onshape using MKCAD/FeatureScripts and calculate torque and speed",
      ],
      application:
        "Define drivetrain and mechanism requirements for your team’s season game and build a basic Onshape subassembly with power transmission calculations.",
      reviewed: false,
    },
  },
  "FRC/outreach": {
    tr: {
      outcomes: [
        "Nitel ve nicel veri türlerini ayırt ederek etkinlik verilerini düzenli tutma",
        "Fikir geliştirme, proje kategorileri ve süreç/rapor yönetimi uygulama",
        "İletişim kanalları, scouting ve networking ile topluluk projelerini büyütme",
      ],
      application:
        "Takımının bir sonraki topluluk etkinliği için hedef kitle, 5N1K veri planı ve etki ölçütlerini içeren kısa bir proje raporu hazırla.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Distinguish qualitative and quantitative data to keep event records organized",
        "Apply ideation, project categorization, and process/report management",
        "Grow community projects through communication channels, scouting, and networking",
      ],
      application:
        "Prepare a short project report for your team’s next community event covering target audience, a structured data plan, and impact metrics.",
      reviewed: false,
    },
  },
  "FRC/fundraising": {
    tr: {
      outcomes: [
        "FRC maliyet kalemlerini (kayıt, robot, proje, seyahat ve ürün) bütçeleme",
        "Nakdi, hizmet ve ürün sponsorlukları ile iş birlikleri planlama",
        "Business Model Canvas ve hibe başvurularıyla sürdürülebilir kaynak oluşturma",
      ],
      application:
        "Takımın sezon bütçe kalemlerini çıkarıp potansiyel bir sponsor için nakdi, hizmet veya ürün destek teklifi taslağı oluştur.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Budget core FRC cost items including registration, robot, projects, travel, and merchandise",
        "Plan cash, service, and product sponsorships alongside team partnerships",
        "Build sustainable funding using the Business Model Canvas and grant applications",
      ],
      application:
        "List your team’s seasonal budget items and draft a tailored cash, service, or product sponsorship proposal for a prospective partner.",
      reviewed: false,
    },
  },
  "FRC/media": {
    tr: {
      outcomes: [
        "Marka kimliği ve konumlandırma unsurlarını (renk, yazı tipi, logo, motto) belirleme",
        "Algoritma, yayın takvimi ve içerik kategorilerine göre sosyal medya planı hazırlama",
        "KPI metriklerini (erişim, etkileşim, CTR) izleyerek video prodüksiyonu ve tasarım süreçlerini yönetme",
      ],
      application:
        "Takımın marka kurallarına uygun haftalık bir içerik takvimi çıkarıp hedef KPI’larla birlikte kısa bir video veya gönderi taslağı üret.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Define brand identity and positioning elements (colors, typography, logo, and motto)",
        "Build a social media plan around algorithms, posting schedules, and content categories",
        "Manage video production and design workflows while tracking KPIs (reach, engagement, CTR)",
      ],
      application:
        "Create a weekly content schedule aligned with your team’s brand guidelines and produce a short video or post draft with target KPIs.",
      reviewed: false,
    },
  },
  "FRC/sustainability": {
    tr: {
      outcomes: [
        "Temel FRC takım belgelerini (Pitch Deck, Handbook, Business/Fundraising Plan, Branding Guideline) hazırlama",
        "Yapılandırılmış dokümantasyon adımlarını ve envanter yönetimini uygulama",
        "Çevrimiçi görev, belge ve iletişim araçlarıyla bilgiyi gelecek sezona aktarma",
      ],
      application:
        "Takımın bir temel belgesini dört adımlı dokümantasyon düzeniyle yapılandırıp görev paylaşımı ve envanter takibini ortak klasörde düzenle.",
      reviewed: false,
    },
    en: {
      outcomes: [
        "Prepare core FRC team documents (Pitch Deck, Handbook, Business/Fundraising Plan, Branding Guideline)",
        "Apply structured documentation steps and team inventory management",
        "Transfer team knowledge to future seasons using online task, document, and communication tools",
      ],
      application:
        "Structure one core team document using the four-step documentation workflow and organize task ownership and inventory tracking in a shared workspace.",
      reviewed: false,
    },
  },
};
