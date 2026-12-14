package com.mehmetatakankilic.taskmanagement.infrastructure.persistence;

import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.ReviewDecision;
import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskPriority;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskProgressNoteEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskProgressNoteRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;

/**
 * Idempotent development data seeder.
 * Runs ONLY under the {@code dev} profile; never active in production.
 *
 * <p>Seeds 2 independent workspaces (Alpha Software, Beta Technology), 4 projects
 * (ECOM, MOB, CRM, ERP), 9 active {@code @example.com} test accounts covering every
 * platform, workspace, and project role, plus sample tasks across all workflow states.
 */
@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);
    private static final String DEV_PASSWORD = "Testing12345.";
    private static final String SENTINEL_EMAIL = "owner1@example.com";

    private final TransactionTemplate transactionTemplate;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceSettingsRepository workspaceSettingsRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final ProjectRepository projectRepository;
    private final ProjectSettingsRepository projectSettingsRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final TaskProgressNoteRepository taskProgressNoteRepository;
    private final TaskSubmissionRepository taskSubmissionRepository;
    private final TaskReviewRepository taskReviewRepository;
    private final ActivityLogRepository activityLogRepository;

    public DevDataSeeder(
            TransactionTemplate transactionTemplate,
            PasswordEncoder passwordEncoder,
            Clock clock,
            UserRepository userRepository,
            WorkspaceRepository workspaceRepository,
            WorkspaceSettingsRepository workspaceSettingsRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            ProjectRepository projectRepository,
            ProjectSettingsRepository projectSettingsRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            TaskProgressNoteRepository taskProgressNoteRepository,
            TaskSubmissionRepository taskSubmissionRepository,
            TaskReviewRepository taskReviewRepository,
            ActivityLogRepository activityLogRepository
    ) {
        this.transactionTemplate = transactionTemplate;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.workspaceSettingsRepository = workspaceSettingsRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.projectRepository = projectRepository;
        this.projectSettingsRepository = projectSettingsRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.taskProgressNoteRepository = taskProgressNoteRepository;
        this.taskSubmissionRepository = taskSubmissionRepository;
        this.taskReviewRepository = taskReviewRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        Boolean seeded = transactionTemplate.execute(status -> {
            if (userRepository.existsByEmail(SENTINEL_EMAIL)) {
                return Boolean.FALSE;
            }
            seedAll();
            return Boolean.TRUE;
        });

        if (Boolean.TRUE.equals(seeded)) {
            log.info("DevDataSeeder: seeded 9 @example.com accounts, 2 workspaces, 4 projects, and 14 sample tasks.");
        } else {
            log.info("DevDataSeeder: seed data already present ({} exists); skipping.", SENTINEL_EMAIL);
        }
    }

    private void seedAll() {
        Instant now = clock.instant();
        Instant twoDaysAgo = now.minus(2, ChronoUnit.DAYS);
        Instant oneDayAgo = now.minus(1, ChronoUnit.DAYS);
        Instant sixHoursAgo = now.minus(6, ChronoUnit.HOURS);
        Instant twoHoursAgo = now.minus(2, ChronoUnit.HOURS);
        LocalDate today = LocalDate.ofInstant(now, ZoneOffset.UTC);

        String encodedPassword = passwordEncoder.encode(DEV_PASSWORD);

        // ---------------------------------------------------------------------
        // 1. Users (9 active accounts covering every platform/workspace/project role)
        // ---------------------------------------------------------------------
        UserEntity admin = saveUser("admin@example.com", "System Admin", encodedPassword, PlatformRole.PLATFORM_ADMIN, twoDaysAgo);
        UserEntity owner1 = saveUser("owner1@example.com", "Ahmet Yilmaz (Alpha Owner)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity pm1 = saveUser("pm1@example.com", "Zeynep Kaya (Alpha PM)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity lead1 = saveUser("lead1@example.com", "Emre Demir (Alpha Tech Lead)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity dev1 = saveUser("dev1@example.com", "Mert Sahin (Developer 1)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity dev2 = saveUser("dev2@example.com", "Elif Arslan (Developer 2)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity viewer1 = saveUser("viewer1@example.com", "Can Aydin (Viewer)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity owner2 = saveUser("owner2@example.com", "Selin Celik (Beta Owner)", encodedPassword, PlatformRole.USER, twoDaysAgo);
        UserEntity dev3 = saveUser("dev3@example.com", "Burak Koc (Developer 3)", encodedPassword, PlatformRole.USER, twoDaysAgo);

        // ---------------------------------------------------------------------
        // 2. Workspaces & Workspace Settings
        // ---------------------------------------------------------------------
        WorkspaceEntity alphaWs = saveWorkspace("Alpha Software", owner1.getId(), twoDaysAgo);
        WorkspaceEntity betaWs = saveWorkspace("Beta Technology", owner2.getId(), twoDaysAgo);

        // ---------------------------------------------------------------------
        // 3. Workspace Memberships
        //    (admin@example.com has NO workspace membership -> tests RB-01 isolation)
        //    (dev2@example.com belongs to BOTH Alpha and Beta -> tests multi-workspace switching)
        // ---------------------------------------------------------------------
        WorkspaceMemberEntity alphaOwner = saveWorkspaceMember(alphaWs.getId(), owner1.getId(), WorkspaceRole.OWNER, twoDaysAgo);
        WorkspaceMemberEntity alphaPm = saveWorkspaceMember(alphaWs.getId(), pm1.getId(), WorkspaceRole.ADMIN, twoDaysAgo);
        WorkspaceMemberEntity alphaLead = saveWorkspaceMember(alphaWs.getId(), lead1.getId(), WorkspaceRole.MEMBER, twoDaysAgo);
        WorkspaceMemberEntity alphaDev1 = saveWorkspaceMember(alphaWs.getId(), dev1.getId(), WorkspaceRole.MEMBER, twoDaysAgo);
        WorkspaceMemberEntity alphaDev2 = saveWorkspaceMember(alphaWs.getId(), dev2.getId(), WorkspaceRole.MEMBER, twoDaysAgo);
        WorkspaceMemberEntity alphaViewer = saveWorkspaceMember(alphaWs.getId(), viewer1.getId(), WorkspaceRole.MEMBER, twoDaysAgo);

        WorkspaceMemberEntity betaOwner = saveWorkspaceMember(betaWs.getId(), owner2.getId(), WorkspaceRole.OWNER, twoDaysAgo);
        WorkspaceMemberEntity betaDev2 = saveWorkspaceMember(betaWs.getId(), dev2.getId(), WorkspaceRole.MEMBER, twoDaysAgo);
        WorkspaceMemberEntity betaDev3 = saveWorkspaceMember(betaWs.getId(), dev3.getId(), WorkspaceRole.MEMBER, twoDaysAgo);

        // ---------------------------------------------------------------------
        // 4. Projects & Project Settings (4 projects across 2 workspaces)
        //    ECOM: 6 tasks -> nextTaskNumber = 7 (allowTechLeadReview = true for QA)
        //    MOB : 3 tasks -> nextTaskNumber = 4 (owner1 is NOT a member -> tests AD-01!)
        //    CRM : 3 tasks -> nextTaskNumber = 4
        //    ERP : 2 tasks -> nextTaskNumber = 3
        // ---------------------------------------------------------------------
        ProjectEntity ecom = saveProject(
                alphaWs.getId(),
                "ECOM",
                "E-Commerce Platform",
                "Cok kanalli e-ticaret web ve odeme platformu",
                "https://github.com/alpha-software/ecommerce-platform",
                "main",
                7L,
                alphaOwner.getId(),
                twoDaysAgo,
                true
        );

        ProjectEntity mob = saveProject(
                alphaWs.getId(),
                "MOB",
                "Mobile Application",
                "iOS ve Android musteri mobil uygulamasi (AD-01 gizlilik testi icin owner1 uye degil)",
                "https://github.com/alpha-software/mobile-app",
                "develop",
                4L,
                alphaPm.getId(),
                twoDaysAgo,
                false
        );

        ProjectEntity crm = saveProject(
                betaWs.getId(),
                "CRM",
                "CRM System",
                "Musteri iliskileri ve satis hunisi yonetim sistemi",
                "https://github.com/beta-tech/crm-system",
                "main",
                4L,
                betaOwner.getId(),
                twoDaysAgo,
                false
        );

        ProjectEntity erp = saveProject(
                betaWs.getId(),
                "ERP",
                "ERP System",
                "Stok, faturalandirma ve muhasebe otomasyon sistemi",
                "https://github.com/beta-tech/erp-system",
                "main",
                3L,
                betaOwner.getId(),
                twoDaysAgo,
                false
        );

        // ---------------------------------------------------------------------
        // 5. Project Memberships
        // ---------------------------------------------------------------------
        // Alpha -> ECOM (all 6 Alpha members)
        ProjectMemberEntity ecomOwner = saveProjectMember(alphaWs.getId(), ecom.getId(), alphaOwner.getId(), ProjectRole.PROJECT_ADMIN, twoDaysAgo);
        ProjectMemberEntity ecomPm = saveProjectMember(alphaWs.getId(), ecom.getId(), alphaPm.getId(), ProjectRole.PROJECT_MANAGER, twoDaysAgo);
        saveProjectMember(alphaWs.getId(), ecom.getId(), alphaLead.getId(), ProjectRole.TECH_LEAD, twoDaysAgo);
        ProjectMemberEntity ecomDev1 = saveProjectMember(alphaWs.getId(), ecom.getId(), alphaDev1.getId(), ProjectRole.DEVELOPER, twoDaysAgo);
        ProjectMemberEntity ecomDev2 = saveProjectMember(alphaWs.getId(), ecom.getId(), alphaDev2.getId(), ProjectRole.DEVELOPER, twoDaysAgo);
        saveProjectMember(alphaWs.getId(), ecom.getId(), alphaViewer.getId(), ProjectRole.VIEWER, twoDaysAgo);

        // Alpha -> MOB (pm1 + dev1 ONLY; owner1 intentionally excluded for AD-01 test)
        ProjectMemberEntity mobPm = saveProjectMember(alphaWs.getId(), mob.getId(), alphaPm.getId(), ProjectRole.PROJECT_ADMIN, twoDaysAgo);
        ProjectMemberEntity mobDev1 = saveProjectMember(alphaWs.getId(), mob.getId(), alphaDev1.getId(), ProjectRole.DEVELOPER, twoDaysAgo);

        // Beta -> CRM (owner2 + dev2 + dev3)
        ProjectMemberEntity crmOwner = saveProjectMember(betaWs.getId(), crm.getId(), betaOwner.getId(), ProjectRole.PROJECT_ADMIN, twoDaysAgo);
        ProjectMemberEntity crmDev2 = saveProjectMember(betaWs.getId(), crm.getId(), betaDev2.getId(), ProjectRole.DEVELOPER, twoDaysAgo);
        ProjectMemberEntity crmDev3 = saveProjectMember(betaWs.getId(), crm.getId(), betaDev3.getId(), ProjectRole.DEVELOPER, twoDaysAgo);

        // Beta -> ERP (owner2 + dev3)
        ProjectMemberEntity erpOwner = saveProjectMember(betaWs.getId(), erp.getId(), betaOwner.getId(), ProjectRole.PROJECT_ADMIN, twoDaysAgo);
        ProjectMemberEntity erpDev3 = saveProjectMember(betaWs.getId(), erp.getId(), betaDev3.getId(), ProjectRole.DEVELOPER, twoDaysAgo);

        // ---------------------------------------------------------------------
        // 6. Sample Tasks, Progress Notes, Submissions & Reviews
        // ---------------------------------------------------------------------

        // --- ECOM Tasks (6 tasks across TODO, IN_PROGRESS, IN_REVIEW, DONE) ---
        // ECOM-1: TODO (unassigned -> ready for developer claim test)
        saveTask(
                alphaWs.getId(), ecom.getId(), 1L,
                "Sepet kupon kodu dogrulama servisi",
                "Indirim kuponlarinin son kullanma tarihi, minimum sepet tutari ve tek kullanimlik kurallarini dogrulayan servis yazilmali.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.TODO,
                ecomPm.getId(), null,
                null, "main", null,
                today.plusDays(5), null, null, oneDayAgo
        );

        // ECOM-2: TODO (assigned to dev1 -> ready to start)
        saveTask(
                alphaWs.getId(), ecom.getId(), 2L,
                "Urun filtreleme sayfasinda marka ve fiyat araligi filtresi",
                "Kategori sayfasinda coklu marka secimi ve min-max fiyat filtresi query parametreleri ile calismali.",
                TaskType.SOFTWARE, TaskPriority.MEDIUM, TaskStatus.TODO,
                ecomPm.getId(), ecomDev1.getId(),
                null, "main", null,
                today.plusDays(4), null, null, oneDayAgo
        );

        // ECOM-3: IN_PROGRESS (assigned to dev1 with branch + progress note -> ready to submit)
        TaskEntity ecom3 = saveTask(
                alphaWs.getId(), ecom.getId(), 3L,
                "3D Secure odeme callback entegrasyonu",
                "Banka callback isteginin imza dogrulamasi yapilmali ve siparis durumu atomik olarak guncellenmeli.",
                TaskType.SOFTWARE, TaskPriority.CRITICAL, TaskStatus.IN_PROGRESS,
                ecomOwner.getId(), ecomDev1.getId(),
                "feat/ecom-3-3ds-callback", "main", null,
                today.plusDays(2), oneDayAgo, null, oneDayAgo
        );
        saveProgressNote(
                alphaWs.getId(), ecom.getId(), ecom3.getId(), ecomDev1.getId(),
                "HMAC imza dogrulamasi tamamlandi. Test bankasi sandbox yanitlari icin unit testler eklendi.",
                sixHoursAgo
        );

        // ECOM-4: IN_REVIEW (submitted by dev2 -> ready for pm1/owner1/lead1 review!)
        TaskEntity ecom4 = saveTask(
                alphaWs.getId(), ecom.getId(), 4L,
                "Siparis ozeti PDF fatura olusturma",
                "Tamamlanan siparisler icin musteri ve vergi bilgilerini iceren PDF fatura indirme ucu eklenecek.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.IN_REVIEW,
                ecomPm.getId(), ecomDev2.getId(),
                "feat/ecom-4-pdf-invoice", "main", "https://github.com/alpha-software/ecommerce-platform/pull/42",
                today.plusDays(1), twoDaysAgo, null, twoHoursAgo
        );
        saveProgressNote(
                alphaWs.getId(), ecom.getId(), ecom4.getId(), ecomDev2.getId(),
                "PDF sablonu hazirlandi ve Turkce karakter font destegi dogrulandi.",
                sixHoursAgo
        );
        saveSubmission(
                alphaWs.getId(), ecom.getId(), ecom4.getId(), ecomDev2.getId(), 1,
                "PDF fatura uretimi ve indirme endpointi tamamlandi. 14 entegrasyon testi yesil.",
                "feat/ecom-4-pdf-invoice", "main", "https://github.com/alpha-software/ecommerce-platform/pull/42",
                true, SubmissionStatus.PENDING_REVIEW, twoHoursAgo
        );

        // ECOM-5: DONE (submitted by dev1, approved by pm1)
        TaskEntity ecom5 = saveTask(
                alphaWs.getId(), ecom.getId(), 5L,
                "Urun stok dusumu icin optimistic locking eklenmesi",
                "Ayni urunu es zamanli satin alan kullanicilarda negatif stok olusmamasi icin @Version kontrolu eklenmeli.",
                TaskType.SOFTWARE, TaskPriority.CRITICAL, TaskStatus.DONE,
                ecomOwner.getId(), ecomDev1.getId(),
                "fix/ecom-5-stock-locking", "main", "https://github.com/alpha-software/ecommerce-platform/pull/38",
                today.minusDays(1), twoDaysAgo, sixHoursAgo, sixHoursAgo
        );
        TaskSubmissionEntity ecom5Sub = saveSubmission(
                alphaWs.getId(), ecom.getId(), ecom5.getId(), ecomDev1.getId(), 1,
                "Stock entity uzerine @Version eklendi ve es zamanli siparis senaryosu test edildi.",
                "fix/ecom-5-stock-locking", "main", "https://github.com/alpha-software/ecommerce-platform/pull/38",
                true, SubmissionStatus.APPROVED, oneDayAgo
        );
        saveReview(
                alphaWs.getId(), ecom.getId(), ecom5Sub.getId(), ecomPm.getId(),
                ReviewDecision.APPROVED, "Temiz cozum, concurrency testi gayet net. Eline saglik.", sixHoursAgo
        );

        // ECOM-6: TODO (GENERAL task, unassigned)
        saveTask(
                alphaWs.getId(), ecom.getId(), 6L,
                "Canliya gecis oncesi KVKK ve gizlilik metni kontrolu",
                "Hukuk ekibinden gelen guncel KVKK aydinlatma metni footer ve kayit formuna yerlestirilecek.",
                TaskType.GENERAL, TaskPriority.LOW, TaskStatus.TODO,
                ecomOwner.getId(), null,
                null, null, null,
                today.plusDays(7), null, null, oneDayAgo
        );

        // --- MOB Tasks (3 tasks; owner1 has NO access to these tasks -> AD-01) ---
        saveTask(
                alphaWs.getId(), mob.getId(), 1L,
                "Push bildirim token yenileme akisi",
                "Firebase cihaz tokeni yenilendiginde backend kaydinin sessizce guncellenmesi.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.TODO,
                mobPm.getId(), null,
                null, "develop", null,
                today.plusDays(5), null, null, oneDayAgo
        );

        TaskEntity mob2 = saveTask(
                alphaWs.getId(), mob.getId(), 2L,
                "Biyometrik giris (FaceID / parmak izi) ekrani",
                "Oturum acik kullanicilar icin uygulama acilisinda biyometrik kilit secenegi.",
                TaskType.SOFTWARE, TaskPriority.MEDIUM, TaskStatus.IN_PROGRESS,
                mobPm.getId(), mobDev1.getId(),
                "feat/mob-2-biometric-login", "develop", null,
                today.plusDays(3), oneDayAgo, null, sixHoursAgo
        );
        saveProgressNote(
                alphaWs.getId(), mob.getId(), mob2.getId(), mobDev1.getId(),
                "Android BiometricPrompt akisi tamamlandi, iOS simulator testleri suruyor.",
                twoHoursAgo
        );

        TaskEntity mob3 = saveTask(
                alphaWs.getId(), mob.getId(), 3L,
                "Sepet cevrimdisi onbellek destegi",
                "Internet kesildiginde sepetteki urunlerin lokal veritabanindan yuklenmesi.",
                TaskType.SOFTWARE, TaskPriority.MEDIUM, TaskStatus.IN_REVIEW,
                mobPm.getId(), mobDev1.getId(),
                "feat/mob-3-offline-cart", "develop", "https://github.com/alpha-software/mobile-app/pull/15",
                today.plusDays(2), twoDaysAgo, null, twoHoursAgo
        );
        saveSubmission(
                alphaWs.getId(), mob.getId(), mob3.getId(), mobDev1.getId(), 1,
                "SQLite lokal cache ve yeniden baglanma senkronizasyonu tamamlandi.",
                "feat/mob-3-offline-cart", "develop", "https://github.com/alpha-software/mobile-app/pull/15",
                true, SubmissionStatus.PENDING_REVIEW, twoHoursAgo
        );

        // --- CRM Tasks (3 tasks in Beta Technology -> tenant isolation test) ---
        saveTask(
                betaWs.getId(), crm.getId(), 1L,
                "Musteri adaylarini CSV olarak disa aktarma",
                "Filtrelenmis lead listesinin UTF-8 BOM destekli CSV olarak indirilmesi.",
                TaskType.SOFTWARE, TaskPriority.MEDIUM, TaskStatus.TODO,
                crmOwner.getId(), null,
                null, "main", null,
                today.plusDays(6), null, null, oneDayAgo
        );

        TaskEntity crm2 = saveTask(
                betaWs.getId(), crm.getId(), 2L,
                "Satis firsati asama gecis bildirimleri",
                "Firsat 'Teklif Verildi' asamasina gectiginde sorumlu temsilciye bildirim uretilmesi.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.IN_PROGRESS,
                crmOwner.getId(), crmDev2.getId(),
                "feat/crm-2-stage-notifications", "main", null,
                today.plusDays(3), oneDayAgo, null, sixHoursAgo
        );
        saveProgressNote(
                betaWs.getId(), crm.getId(), crm2.getId(), crmDev2.getId(),
                "Asama gecis event dinleyicisi yazildi, e-posta sablonu hazirlaniyor.",
                twoHoursAgo
        );

        TaskEntity crm3 = saveTask(
                betaWs.getId(), crm.getId(), 3L,
                "Kurumsal musteri notlari tam metin aramasi",
                "Musteri profilindeki gorusme notlarinda hizli arama filtresi.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.IN_REVIEW,
                crmOwner.getId(), crmDev3.getId(),
                "feat/crm-3-notes-search", "main", "https://github.com/beta-tech/crm-system/pull/19",
                today.plusDays(1), twoDaysAgo, null, twoHoursAgo
        );
        saveSubmission(
                betaWs.getId(), crm.getId(), crm3.getId(), crmDev3.getId(), 1,
                "PostgreSQL trigram index ile tam metin arama tamamlandi.",
                "feat/crm-3-notes-search", "main", "https://github.com/beta-tech/crm-system/pull/19",
                true, SubmissionStatus.PENDING_REVIEW, twoHoursAgo
        );

        // --- ERP Tasks (2 tasks in Beta Technology) ---
        saveTask(
                betaWs.getId(), erp.getId(), 1L,
                "Aylik depo stok sayim raporu",
                "Depo bazinda giris-cikis ve kritik stok altindaki urunlerin listelenmesi.",
                TaskType.SOFTWARE, TaskPriority.HIGH, TaskStatus.TODO,
                erpOwner.getId(), erpDev3.getId(),
                null, "main", null,
                today.plusDays(5), null, null, oneDayAgo
        );

        TaskEntity erp2 = saveTask(
                betaWs.getId(), erp.getId(), 2L,
                "E-Fatura XML sema dogrulamasi",
                "GIB UBL-TR 1.2 semasina gore fatura XML cikti kontrolu.",
                TaskType.SOFTWARE, TaskPriority.CRITICAL, TaskStatus.DONE,
                erpOwner.getId(), erpDev3.getId(),
                "feat/erp-2-ubl-validation", "main", "https://github.com/beta-tech/erp-system/pull/9",
                today.minusDays(1), twoDaysAgo, sixHoursAgo, sixHoursAgo
        );
        TaskSubmissionEntity erp2Sub = saveSubmission(
                betaWs.getId(), erp.getId(), erp2.getId(), erpDev3.getId(), 1,
                "XSD dogrulama servisi ve ornek fatura testleri eklendi.",
                "feat/erp-2-ubl-validation", "main", "https://github.com/beta-tech/erp-system/pull/9",
                true, SubmissionStatus.APPROVED, oneDayAgo
        );
        saveReview(
                betaWs.getId(), erp.getId(), erp2Sub.getId(), erpOwner.getId(),
                ReviewDecision.APPROVED, "Dogrulama kurallari eksiksiz calisiyor.", sixHoursAgo
        );

        // ---------------------------------------------------------------------
        // 7. Initial Audit Entries (so Activity/Audit pages have realistic records)
        // ---------------------------------------------------------------------
        saveAudit(AuditScope.PLATFORM, null, null, admin.getId(), "DEV_SEED_INITIALIZED", "SYSTEM", null,
                Map.of("workspaces", 2, "projects", 4, "users", 9), twoDaysAgo);
        saveAudit(AuditScope.WORKSPACE, alphaWs.getId(), null, owner1.getId(), "WORKSPACE_CREATED", "WORKSPACE", alphaWs.getId(),
                Map.of("name", alphaWs.getName()), twoDaysAgo);
        saveAudit(AuditScope.WORKSPACE, betaWs.getId(), null, owner2.getId(), "WORKSPACE_CREATED", "WORKSPACE", betaWs.getId(),
                Map.of("name", betaWs.getName()), twoDaysAgo);
        saveAudit(AuditScope.PROJECT, alphaWs.getId(), ecom.getId(), owner1.getId(), "PROJECT_CREATED", "PROJECT", ecom.getId(),
                Map.of("code", ecom.getCode(), "name", ecom.getName()), twoDaysAgo);
        saveAudit(AuditScope.PROJECT, alphaWs.getId(), ecom.getId(), pm1.getId(), "REVIEW_APPROVED", "TASK", ecom5.getId(),
                Map.of("taskNumber", ecom5.getTaskNumber(), "decision", "APPROVED"), sixHoursAgo);
        saveAudit(AuditScope.PROJECT, betaWs.getId(), crm.getId(), owner2.getId(), "PROJECT_CREATED", "PROJECT", crm.getId(),
                Map.of("code", crm.getCode(), "name", crm.getName()), twoDaysAgo);
    }

    private UserEntity saveUser(
            String email,
            String fullName,
            String passwordHash,
            PlatformRole role,
            Instant now
    ) {
        return userRepository.save(new UserEntity(
                UUID.randomUUID(),
                email,
                fullName,
                passwordHash,
                UserStatus.ACTIVE,
                role,
                now,
                now,
                now
        ));
    }

    private WorkspaceEntity saveWorkspace(String name, UUID createdBy, Instant now) {
        WorkspaceEntity ws = workspaceRepository.save(new WorkspaceEntity(
                UUID.randomUUID(),
                name,
                createdBy,
                now,
                now
        ));
        workspaceSettingsRepository.save(new WorkspaceSettingsEntity(ws.getId(), false, now));
        return ws;
    }

    private WorkspaceMemberEntity saveWorkspaceMember(
            UUID workspaceId,
            UUID userId,
            WorkspaceRole role,
            Instant joinedAt
    ) {
        return workspaceMemberRepository.save(new WorkspaceMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                userId,
                role,
                WorkspaceMemberStatus.ACTIVE,
                joinedAt,
                null
        ));
    }

    private ProjectEntity saveProject(
            UUID workspaceId,
            String code,
            String name,
            String description,
            String repositoryUrl,
            String defaultTargetBranch,
            long nextTaskNumber,
            UUID createdByMemberId,
            Instant now,
            boolean allowTechLeadReview
    ) {
        ProjectEntity project = projectRepository.save(new ProjectEntity(
                UUID.randomUUID(),
                workspaceId,
                code,
                name,
                description,
                repositoryUrl,
                defaultTargetBranch,
                nextTaskNumber,
                createdByMemberId,
                now,
                now
        ));
        ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(project.getId(), workspaceId, now);
        settings.setAllowTechLeadReview(allowTechLeadReview);
        projectSettingsRepository.save(settings);
        return project;
    }

    private ProjectMemberEntity saveProjectMember(
            UUID workspaceId,
            UUID projectId,
            UUID workspaceMemberId,
            ProjectRole role,
            Instant joinedAt
    ) {
        return projectMemberRepository.save(new ProjectMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                workspaceMemberId,
                role,
                ProjectMemberStatus.ACTIVE,
                joinedAt,
                null
        ));
    }

    private TaskEntity saveTask(
            UUID workspaceId,
            UUID projectId,
            long taskNumber,
            String title,
            String description,
            TaskType taskType,
            TaskPriority priority,
            TaskStatus status,
            UUID createdByMemberId,
            UUID assigneeMemberId,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl,
            LocalDate dueDate,
            Instant startedAt,
            Instant completedAt,
            Instant timestamp
    ) {
        TaskEntity task = new TaskEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskNumber,
                title,
                description,
                taskType,
                priority,
                status,
                createdByMemberId,
                assigneeMemberId,
                sourceBranch,
                targetBranch,
                mergeRequestUrl,
                dueDate,
                timestamp,
                timestamp
        );
        task.setStartedAt(startedAt);
        task.setCompletedAt(completedAt);
        return taskRepository.save(task);
    }

    private void saveProgressNote(
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            UUID authorMemberId,
            String body,
            Instant createdAt
    ) {
        taskProgressNoteRepository.save(new TaskProgressNoteEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskId,
                authorMemberId,
                body,
                createdAt
        ));
    }

    private TaskSubmissionEntity saveSubmission(
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            UUID submittedByMemberId,
            int attemptNumber,
            String submissionNote,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl,
            boolean reviewRequired,
            SubmissionStatus status,
            Instant submittedAt
    ) {
        return taskSubmissionRepository.save(new TaskSubmissionEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskId,
                submittedByMemberId,
                attemptNumber,
                submissionNote,
                sourceBranch,
                targetBranch,
                mergeRequestUrl,
                reviewRequired,
                status,
                submittedAt
        ));
    }

    private void saveReview(
            UUID workspaceId,
            UUID projectId,
            UUID submissionId,
            UUID reviewerMemberId,
            ReviewDecision decision,
            String feedback,
            Instant reviewedAt
    ) {
        taskReviewRepository.save(new TaskReviewEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                submissionId,
                reviewerMemberId,
                decision,
                feedback,
                reviewedAt
        ));
    }

    private void saveAudit(
            AuditScope scope,
            UUID workspaceId,
            UUID projectId,
            UUID actorUserId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> details,
            Instant occurredAt
    ) {
        activityLogRepository.save(new ActivityLogEntity(
                UUID.randomUUID(),
                scope,
                workspaceId,
                projectId,
                actorUserId,
                action,
                entityType,
                entityId,
                details,
                occurredAt
        ));
    }
}
