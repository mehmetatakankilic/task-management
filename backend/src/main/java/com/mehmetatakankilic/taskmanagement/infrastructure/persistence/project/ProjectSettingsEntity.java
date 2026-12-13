package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * JPA entity mapped to the {@code project_settings} table (1:1 with {@code projects}).
 * Holds the 17 configurable per-project workflow and permission toggles.
 */
@Entity
@Table(name = "project_settings")
public class ProjectSettingsEntity {

    @Id
    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "allow_manager_invite", nullable = false)
    private boolean allowManagerInvite;

    @Column(name = "allow_tech_lead_invite", nullable = false)
    private boolean allowTechLeadInvite;

    @Column(name = "allow_manager_add_member", nullable = false)
    private boolean allowManagerAddMember;

    @Column(name = "allow_tech_lead_add_member", nullable = false)
    private boolean allowTechLeadAddMember;

    @Column(name = "allow_developer_create_task", nullable = false)
    private boolean allowDeveloperCreateTask;

    @Column(name = "allow_admin_work", nullable = false)
    private boolean allowAdminWork;

    @Column(name = "allow_manager_work", nullable = false)
    private boolean allowManagerWork;

    @Column(name = "allow_tech_lead_work", nullable = false)
    private boolean allowTechLeadWork;

    @Column(name = "allow_tech_lead_review", nullable = false)
    private boolean allowTechLeadReview;

    @Column(name = "allow_tech_lead_audit_view", nullable = false)
    private boolean allowTechLeadAuditView;

    @Column(name = "require_branch", nullable = false)
    private boolean requireBranch;

    @Column(name = "require_merge_request", nullable = false)
    private boolean requireMergeRequest;

    @Column(name = "review_required", nullable = false)
    private boolean reviewRequired;

    @Column(name = "submission_notes_required", nullable = false)
    private boolean submissionNotesRequired;

    @Column(name = "allow_developer_claim", nullable = false)
    private boolean allowDeveloperClaim;

    @Column(name = "allow_developer_release", nullable = false)
    private boolean allowDeveloperRelease;

    @Column(name = "allow_developer_view_others", nullable = false)
    private boolean allowDeveloperViewOthers;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProjectSettingsEntity() {
        // Required by JPA
    }

    public static ProjectSettingsEntity defaults(UUID projectId, UUID workspaceId, Instant now) {
        ProjectSettingsEntity settings = new ProjectSettingsEntity();
        settings.projectId = Objects.requireNonNull(projectId, "projectId must not be null");
        settings.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        settings.allowManagerInvite = false;
        settings.allowTechLeadInvite = false;
        settings.allowManagerAddMember = false;
        settings.allowTechLeadAddMember = false;
        settings.allowDeveloperCreateTask = false;
        settings.allowAdminWork = false;
        settings.allowManagerWork = false;
        settings.allowTechLeadWork = false;
        settings.allowTechLeadReview = false;
        settings.allowTechLeadAuditView = false;
        settings.requireBranch = false;
        settings.requireMergeRequest = false;
        settings.reviewRequired = true;
        settings.submissionNotesRequired = true;
        settings.allowDeveloperClaim = true;
        settings.allowDeveloperRelease = true;
        settings.allowDeveloperViewOthers = true;
        settings.updatedAt = Objects.requireNonNull(now, "now must not be null");
        return settings;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getWorkspaceId() {
        return workspaceId;
    }

    public boolean isAllowManagerInvite() {
        return allowManagerInvite;
    }

    public void setAllowManagerInvite(boolean allowManagerInvite) {
        this.allowManagerInvite = allowManagerInvite;
    }

    public boolean isAllowTechLeadInvite() {
        return allowTechLeadInvite;
    }

    public void setAllowTechLeadInvite(boolean allowTechLeadInvite) {
        this.allowTechLeadInvite = allowTechLeadInvite;
    }

    public boolean isAllowManagerAddMember() {
        return allowManagerAddMember;
    }

    public void setAllowManagerAddMember(boolean allowManagerAddMember) {
        this.allowManagerAddMember = allowManagerAddMember;
    }

    public boolean isAllowTechLeadAddMember() {
        return allowTechLeadAddMember;
    }

    public void setAllowTechLeadAddMember(boolean allowTechLeadAddMember) {
        this.allowTechLeadAddMember = allowTechLeadAddMember;
    }

    public boolean isAllowDeveloperCreateTask() {
        return allowDeveloperCreateTask;
    }

    public void setAllowDeveloperCreateTask(boolean allowDeveloperCreateTask) {
        this.allowDeveloperCreateTask = allowDeveloperCreateTask;
    }

    public boolean isAllowAdminWork() {
        return allowAdminWork;
    }

    public void setAllowAdminWork(boolean allowAdminWork) {
        this.allowAdminWork = allowAdminWork;
    }

    public boolean isAllowManagerWork() {
        return allowManagerWork;
    }

    public void setAllowManagerWork(boolean allowManagerWork) {
        this.allowManagerWork = allowManagerWork;
    }

    public boolean isAllowTechLeadWork() {
        return allowTechLeadWork;
    }

    public void setAllowTechLeadWork(boolean allowTechLeadWork) {
        this.allowTechLeadWork = allowTechLeadWork;
    }

    public boolean isAllowTechLeadReview() {
        return allowTechLeadReview;
    }

    public void setAllowTechLeadReview(boolean allowTechLeadReview) {
        this.allowTechLeadReview = allowTechLeadReview;
    }

    public boolean isAllowTechLeadAuditView() {
        return allowTechLeadAuditView;
    }

    public void setAllowTechLeadAuditView(boolean allowTechLeadAuditView) {
        this.allowTechLeadAuditView = allowTechLeadAuditView;
    }

    public boolean isRequireBranch() {
        return requireBranch;
    }

    public void setRequireBranch(boolean requireBranch) {
        this.requireBranch = requireBranch;
    }

    public boolean isRequireMergeRequest() {
        return requireMergeRequest;
    }

    public void setRequireMergeRequest(boolean requireMergeRequest) {
        this.requireMergeRequest = requireMergeRequest;
    }

    public boolean isReviewRequired() {
        return reviewRequired;
    }

    public void setReviewRequired(boolean reviewRequired) {
        this.reviewRequired = reviewRequired;
    }

    public boolean isSubmissionNotesRequired() {
        return submissionNotesRequired;
    }

    public void setSubmissionNotesRequired(boolean submissionNotesRequired) {
        this.submissionNotesRequired = submissionNotesRequired;
    }

    public boolean isAllowDeveloperClaim() {
        return allowDeveloperClaim;
    }

    public void setAllowDeveloperClaim(boolean allowDeveloperClaim) {
        this.allowDeveloperClaim = allowDeveloperClaim;
    }

    public boolean isAllowDeveloperRelease() {
        return allowDeveloperRelease;
    }

    public void setAllowDeveloperRelease(boolean allowDeveloperRelease) {
        this.allowDeveloperRelease = allowDeveloperRelease;
    }

    public boolean isAllowDeveloperViewOthers() {
        return allowDeveloperViewOthers;
    }

    public void setAllowDeveloperViewOthers(boolean allowDeveloperViewOthers) {
        this.allowDeveloperViewOthers = allowDeveloperViewOthers;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }
}
