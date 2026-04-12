//! OWASP API Security Top 10 — Automated Compliance Checks
//!
//! Each variant of `OwaspCheck` maps to a specific OWASP API Security risk.
//! The `OwaspAuditor` runs a battery of checks against a target and produces
//! structured findings tagged with the corresponding OWASP reference.

use serde::{Deserialize, Serialize};
use crate::ml::Severity;
use crate::report::Finding;

// ─── OWASP API Security Top 10 Enum ────────────────────────────

/// The ten most critical API security risks as defined by the
/// OWASP API Security Project (2023 edition).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum OwaspCheck {
    /// API1:2023 — Broken Object Level Authorization
    BrokenObjectLevelAuthorization,
    /// API2:2023 — Broken Authentication
    BrokenAuthentication,
    /// API3:2023 — Broken Object Property Level Authorization (formerly Excessive Data Exposure)
    ExcessiveDataExposure,
    /// API4:2023 — Unrestricted Resource Consumption (formerly Lack of Resources & Rate Limiting)
    LackOfResourcesRateLimiting,
    /// API5:2023 — Broken Function Level Authorization
    BrokenFunctionLevelAuthorization,
    /// API6:2023 — Unrestricted Access to Sensitive Business Flows (formerly Mass Assignment)
    MassAssignment,
    /// API7:2023 — Server Side Request Forgery (formerly Security Misconfiguration)
    SecurityMisconfiguration,
    /// API8:2023 — Security Misconfiguration (formerly Injection)
    Injection,
    /// API9:2023 — Improper Inventory Management (formerly Improper Assets Management)
    ImproperAssetsManagement,
    /// API10:2023 — Unsafe Consumption of APIs (formerly Insufficient Logging)
    InsufficientLoggingMonitoring,
}

impl OwaspCheck {
    /// OWASP reference identifier (e.g. "API1:2023").
    pub fn id(&self) -> &'static str {
        match self {
            Self::BrokenObjectLevelAuthorization => "API1:2023",
            Self::BrokenAuthentication => "API2:2023",
            Self::ExcessiveDataExposure => "API3:2023",
            Self::LackOfResourcesRateLimiting => "API4:2023",
            Self::BrokenFunctionLevelAuthorization => "API5:2023",
            Self::MassAssignment => "API6:2023",
            Self::SecurityMisconfiguration => "API7:2023",
            Self::Injection => "API8:2023",
            Self::ImproperAssetsManagement => "API9:2023",
            Self::InsufficientLoggingMonitoring => "API10:2023",
        }
    }

    /// Human-readable short title.
    pub fn title(&self) -> &'static str {
        match self {
            Self::BrokenObjectLevelAuthorization => "Broken Object Level Authorization",
            Self::BrokenAuthentication => "Broken Authentication",
            Self::ExcessiveDataExposure => "Broken Object Property Level Authorization",
            Self::LackOfResourcesRateLimiting => "Unrestricted Resource Consumption",
            Self::BrokenFunctionLevelAuthorization => "Broken Function Level Authorization",
            Self::MassAssignment => "Unrestricted Access to Sensitive Business Flows",
            Self::SecurityMisconfiguration => "Server Side Request Forgery",
            Self::Injection => "Security Misconfiguration",
            Self::ImproperAssetsManagement => "Improper Inventory Management",
            Self::InsufficientLoggingMonitoring => "Unsafe Consumption of APIs",
        }
    }

    /// Official OWASP reference URL for this risk.
    pub fn reference_url(&self) -> &'static str {
        match self {
            Self::BrokenObjectLevelAuthorization => "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/",
            Self::BrokenAuthentication => "https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/",
            Self::ExcessiveDataExposure => "https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/",
            Self::LackOfResourcesRateLimiting => "https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/",
            Self::BrokenFunctionLevelAuthorization => "https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/",
            Self::MassAssignment => "https://owasp.org/API-Security/editions/2023/en/0xa6-unrestricted-access-to-sensitive-business-flows/",
            Self::SecurityMisconfiguration => "https://owasp.org/API-Security/editions/2023/en/0xa7-server-side-request-forgery/",
            Self::Injection => "https://owasp.org/API-Security/editions/2023/en/0xa8-security-misconfiguration/",
            Self::ImproperAssetsManagement => "https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/",
            Self::InsufficientLoggingMonitoring => "https://owasp.org/API-Security/editions/2023/en/0xaa-unsafe-consumption-of-apis/",
        }
    }

    /// Returns all ten checks in canonical order.
    pub fn all() -> Vec<Self> {
        vec![
            Self::BrokenObjectLevelAuthorization,
            Self::BrokenAuthentication,
            Self::ExcessiveDataExposure,
            Self::LackOfResourcesRateLimiting,
            Self::BrokenFunctionLevelAuthorization,
            Self::MassAssignment,
            Self::SecurityMisconfiguration,
            Self::Injection,
            Self::ImproperAssetsManagement,
            Self::InsufficientLoggingMonitoring,
        ]
    }
}

// ─── OWASP Auditor ──────────────────────────────────────────────

/// Configuration for the OWASP audit runner.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OwaspAuditRequest {
    pub target_url: String,
    #[serde(default)]
    pub auth_token: Option<String>,
    #[serde(default)]
    pub checks: Option<Vec<String>>,
}

/// A single result from one OWASP check.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OwaspCheckResult {
    pub check_id: String,
    pub check_title: String,
    pub status: OwaspCheckStatus,
    pub finding: Option<OwaspFinding>,
    pub reference_url: String,
}

/// Whether a specific check passed, failed, or was skipped.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum OwaspCheckStatus {
    Pass,
    Fail,
    Warning,
    Skipped,
    Error,
}

/// A structured finding from an OWASP check.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OwaspFinding {
    pub owasp_id: String,
    pub severity: Severity,
    pub title: String,
    pub description: String,
    pub evidence: String,
    pub remediation: String,
    pub cvss_vector: Option<String>,
    pub cwe_id: Option<String>,
}

/// Full report from an OWASP audit run.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OwaspAuditReport {
    pub target_url: String,
    pub timestamp: String,
    pub total_checks: usize,
    pub passed: usize,
    pub failed: usize,
    pub warnings: usize,
    pub skipped: usize,
    pub results: Vec<OwaspCheckResult>,
    pub findings: Vec<OwaspFinding>,
}

/// Orchestrates OWASP API Security Top 10 checks against a target.
pub struct OwaspAuditor {
    client: reqwest::Client,
}

impl OwaspAuditor {
    pub fn new() -> Self {
        Self {
            client: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(10))
                .danger_accept_invalid_certs(true)
                .build()
                .unwrap_or_default(),
        }
    }

    /// Run all (or selected) OWASP checks against the target.
    pub async fn run(&self, request: &OwaspAuditRequest) -> OwaspAuditReport {
        let checks = OwaspCheck::all();
        let mut results = Vec::new();
        let mut findings = Vec::new();

        for check in &checks {
            let result = self.run_single_check(check, request).await;
            if let Some(ref f) = result.finding {
                findings.push(f.clone());
            }
            results.push(result);
        }

        let passed = results.iter().filter(|r| r.status == OwaspCheckStatus::Pass).count();
        let failed = results.iter().filter(|r| r.status == OwaspCheckStatus::Fail).count();
        let warnings = results.iter().filter(|r| r.status == OwaspCheckStatus::Warning).count();
        let skipped = results.iter().filter(|r| r.status == OwaspCheckStatus::Skipped).count();

        OwaspAuditReport {
            target_url: request.target_url.clone(),
            timestamp: chrono::Utc::now().to_rfc3339(),
            total_checks: results.len(),
            passed,
            failed,
            warnings,
            skipped,
            results,
            findings,
        }
    }

    async fn run_single_check(&self, check: &OwaspCheck, req: &OwaspAuditRequest) -> OwaspCheckResult {
        let base = OwaspCheckResult {
            check_id: check.id().to_string(),
            check_title: check.title().to_string(),
            status: OwaspCheckStatus::Skipped,
            finding: None,
            reference_url: check.reference_url().to_string(),
        };

        match check {
            OwaspCheck::BrokenObjectLevelAuthorization => self.check_bola(req, base).await,
            OwaspCheck::BrokenAuthentication => self.check_broken_auth(req, base).await,
            OwaspCheck::ExcessiveDataExposure => self.check_excessive_data(req, base).await,
            OwaspCheck::LackOfResourcesRateLimiting => self.check_rate_limiting(req, base).await,
            OwaspCheck::BrokenFunctionLevelAuthorization => self.check_bfla(req, base).await,
            OwaspCheck::MassAssignment => self.check_mass_assignment(req, base).await,
            OwaspCheck::SecurityMisconfiguration => self.check_security_misconfig(req, base).await,
            OwaspCheck::Injection => self.check_injection(req, base).await,
            OwaspCheck::ImproperAssetsManagement => self.check_improper_assets(req, base).await,
            OwaspCheck::InsufficientLoggingMonitoring => self.check_insufficient_logging(req, base).await,
        }
    }

    // ── API1: BOLA ──────────────────────────────────────────────

    async fn check_bola(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Try accessing resource with sequential IDs without auth
        let test_paths = ["/api/users/1", "/api/users/2", "/api/items/1"];
        let mut accessible = 0;

        for path in &test_paths {
            let url = format!("{}{}", req.target_url.trim_end_matches('/'), path);
            if let Ok(resp) = self.client.get(&url).send().await {
                if resp.status().is_success() {
                    accessible += 1;
                }
            }
        }

        if accessible >= 2 {
            result.status = OwaspCheckStatus::Warning;
            result.finding = Some(OwaspFinding {
                owasp_id: "API1:2023".to_string(),
                severity: Severity::Warning,
                title: "Potential BOLA — Sequential Resource Access".to_string(),
                description: "Multiple resources are accessible via sequential IDs without additional authorization checks.".to_string(),
                evidence: format!("{}/{} test paths returned 200 OK without explicit authorization", accessible, test_paths.len()),
                remediation: "Implement object-level authorization checks. Use UUIDs instead of sequential IDs.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:L/A:N".to_string()),
                cwe_id: Some("CWE-639".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API2: Broken Authentication ─────────────────────────────

    async fn check_broken_auth(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Check if unauthenticated access is allowed to protected-sounding endpoints
        let protected_paths = ["/api/admin", "/api/profile", "/api/settings", "/api/dashboard"];
        let mut unauth_accessible = 0;

        for path in &protected_paths {
            let url = format!("{}{}", req.target_url.trim_end_matches('/'), path);
            if let Ok(resp) = self.client.get(&url).send().await {
                if resp.status().is_success() {
                    unauth_accessible += 1;
                }
            }
        }

        if unauth_accessible > 0 {
            result.status = OwaspCheckStatus::Fail;
            result.finding = Some(OwaspFinding {
                owasp_id: "API2:2023".to_string(),
                severity: Severity::Critical,
                title: "Broken Authentication — Unprotected Endpoints".to_string(),
                description: "Sensitive endpoints are accessible without authentication.".to_string(),
                evidence: format!("{} protected-sounding endpoints returned 200 without auth token", unauth_accessible),
                remediation: "Enforce authentication on all sensitive endpoints. Use strong session management.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N".to_string()),
                cwe_id: Some("CWE-287".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API3: Excessive Data Exposure ───────────────────────────

    async fn check_excessive_data(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Check if API responses contain potentially sensitive fields
        let url = req.target_url.clone();
        let mut builder = self.client.get(&url);
        if let Some(ref token) = req.auth_token {
            builder = builder.header("Authorization", format!("Bearer {}", token));
        }

        if let Ok(resp) = builder.send().await {
            if let Ok(body) = resp.text().await {
                let sensitive_patterns = ["password", "secret", "ssn", "credit_card", "private_key", "api_key", "internal_id"];
                let body_lower = body.to_lowercase();
                let hits: Vec<&str> = sensitive_patterns.iter().filter(|p| body_lower.contains(*p)).copied().collect();

                if !hits.is_empty() {
                    result.status = OwaspCheckStatus::Warning;
                    result.finding = Some(OwaspFinding {
                        owasp_id: "API3:2023".to_string(),
                        severity: Severity::Warning,
                        title: "Potential Excessive Data Exposure".to_string(),
                        description: "API response may contain sensitive data fields that should not be exposed.".to_string(),
                        evidence: format!("Detected sensitive field names in response: {:?}", hits),
                        remediation: "Filter API responses to exclude sensitive fields. Use DTOs and response schemas.".to_string(),
                        cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N".to_string()),
                        cwe_id: Some("CWE-213".to_string()),
                    });
                } else {
                    result.status = OwaspCheckStatus::Pass;
                }
            } else {
                result.status = OwaspCheckStatus::Pass;
            }
        } else {
            result.status = OwaspCheckStatus::Error;
        }

        result
    }

    // ── API4: Rate Limiting ─────────────────────────────────────

    async fn check_rate_limiting(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Send 20 rapid requests and check if rate limiting kicks in
        let url = req.target_url.clone();
        let mut got_429 = false;
        let mut has_rl_headers = false;

        for _ in 0..20 {
            if let Ok(resp) = self.client.get(&url).send().await {
                if resp.status().as_u16() == 429 {
                    got_429 = true;
                    break;
                }
                // Check for rate limit headers
                let headers = resp.headers();
                if headers.contains_key("x-ratelimit-limit")
                    || headers.contains_key("x-ratelimit-remaining")
                    || headers.contains_key("retry-after")
                    || headers.contains_key("ratelimit-limit")
                {
                    has_rl_headers = true;
                }
            }
        }

        if !got_429 && !has_rl_headers {
            result.status = OwaspCheckStatus::Fail;
            result.finding = Some(OwaspFinding {
                owasp_id: "API4:2023".to_string(),
                severity: Severity::Warning,
                title: "No Rate Limiting Detected".to_string(),
                description: "The API does not appear to enforce rate limiting after 20 rapid requests.".to_string(),
                evidence: "No 429 status code or rate-limit headers observed in 20 sequential requests.".to_string(),
                remediation: "Implement rate limiting using token bucket or sliding window algorithms. Add X-RateLimit-* headers.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H".to_string()),
                cwe_id: Some("CWE-770".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API5: BFLA ──────────────────────────────────────────────

    async fn check_bfla(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Try accessing admin-level endpoints with regular user auth
        let admin_paths = ["/api/admin/users", "/api/admin/config", "/api/admin/logs", "/api/internal"];
        let mut accessible = 0;

        for path in &admin_paths {
            let url = format!("{}{}", req.target_url.trim_end_matches('/'), path);
            let mut builder = self.client.get(&url);
            if let Some(ref token) = req.auth_token {
                builder = builder.header("Authorization", format!("Bearer {}", token));
            }
            if let Ok(resp) = builder.send().await {
                if resp.status().is_success() {
                    accessible += 1;
                }
            }
        }

        if accessible > 0 {
            result.status = OwaspCheckStatus::Warning;
            result.finding = Some(OwaspFinding {
                owasp_id: "API5:2023".to_string(),
                severity: Severity::Critical,
                title: "Potential Broken Function Level Authorization".to_string(),
                description: "Admin-level endpoints appear accessible with the current authorization level.".to_string(),
                evidence: format!("{}/{} admin endpoints returned 200 OK", accessible, admin_paths.len()),
                remediation: "Implement role-based access control (RBAC). Deny by default, allow by explicit role.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N".to_string()),
                cwe_id: Some("CWE-285".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API6: Mass Assignment ───────────────────────────────────

    async fn check_mass_assignment(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Try sending extra fields (role, isAdmin) in a POST/PUT request
        let url = format!("{}/api/users", req.target_url.trim_end_matches('/'));
        let payload = serde_json::json!({
            "name": "test_user",
            "email": "test@example.com",
            "role": "admin",
            "isAdmin": true,
            "verified": true
        });

        let mut builder = self.client.post(&url).json(&payload);
        if let Some(ref token) = req.auth_token {
            builder = builder.header("Authorization", format!("Bearer {}", token));
        }

        if let Ok(resp) = builder.send().await {
            if resp.status().is_success() {
                if let Ok(body) = resp.text().await {
                    let body_lower = body.to_lowercase();
                    if body_lower.contains("\"role\":\"admin\"") || body_lower.contains("\"isadmin\":true") {
                        result.status = OwaspCheckStatus::Fail;
                        result.finding = Some(OwaspFinding {
                            owasp_id: "API6:2023".to_string(),
                            severity: Severity::Critical,
                            title: "Mass Assignment Vulnerability".to_string(),
                            description: "The API accepted privileged fields (role, isAdmin) in the request body.".to_string(),
                            evidence: "Sent {role: admin, isAdmin: true} — these values were reflected in the response.".to_string(),
                            remediation: "Use allowlists for accepted fields. Never bind request data directly to internal models.".to_string(),
                            cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N".to_string()),
                            cwe_id: Some("CWE-915".to_string()),
                        });
                        return result;
                    }
                }
            }
        }

        result.status = OwaspCheckStatus::Pass;
        result
    }

    // ── API7: Security Misconfiguration ─────────────────────────

    async fn check_security_misconfig(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        let url = req.target_url.clone();
        let mut issues: Vec<String> = Vec::new();

        if let Ok(resp) = self.client.get(&url).send().await {
            let headers = resp.headers();

            // Check for missing security headers
            if !headers.contains_key("x-content-type-options") {
                issues.push("Missing X-Content-Type-Options header".to_string());
            }
            if !headers.contains_key("x-frame-options") && !headers.contains_key("content-security-policy") {
                issues.push("Missing X-Frame-Options or CSP header".to_string());
            }
            if !headers.contains_key("strict-transport-security") {
                issues.push("Missing Strict-Transport-Security (HSTS) header".to_string());
            }

            // Check for verbose Server header
            if let Some(server) = headers.get("server") {
                let sv = server.to_str().unwrap_or_default();
                if sv.contains('/') {
                    issues.push(format!("Verbose Server header exposes version: {}", sv));
                }
            }

            // Check for CORS wildcard
            if let Some(cors) = headers.get("access-control-allow-origin") {
                if cors.to_str().unwrap_or_default() == "*" {
                    issues.push("CORS allows all origins (*)".to_string());
                }
            }
        }

        if !issues.is_empty() {
            result.status = if issues.len() >= 3 { OwaspCheckStatus::Fail } else { OwaspCheckStatus::Warning };
            result.finding = Some(OwaspFinding {
                owasp_id: "API7:2023".to_string(),
                severity: if issues.len() >= 3 { Severity::Warning } else { Severity::Normal },
                title: "Security Misconfiguration Detected".to_string(),
                description: "Missing or misconfigured security headers were detected.".to_string(),
                evidence: issues.join("; "),
                remediation: "Add X-Content-Type-Options, HSTS, CSP headers. Remove version info from Server header. Restrict CORS origins.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:N".to_string()),
                cwe_id: Some("CWE-16".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API8: Injection ─────────────────────────────────────────

    async fn check_injection(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        let test_payloads = [
            ("SQL Injection", "' OR '1'='1' --"),
            ("XSS", "<script>alert(1)</script>"),
            ("NoSQL Injection", "{\"$gt\": \"\"}"),
            ("Command Injection", "; ls -la"),
        ];

        let base_url = req.target_url.clone();
        let mut vulnerable_to: Vec<String> = Vec::new();

        for (name, payload) in &test_payloads {
            // Test via query parameter
            let url = format!("{}?q={}", base_url, urlencoding::encode(payload));
            if let Ok(resp) = self.client.get(&url).send().await {
                if let Ok(body) = resp.text().await {
                    // Check if payload is reflected unescaped or SQL error is leaked
                    let body_lower = body.to_lowercase();
                    let is_reflected = body.contains(payload);
                    let has_sql_error = body_lower.contains("sql syntax")
                        || body_lower.contains("mysql")
                        || body_lower.contains("postgresql")
                        || body_lower.contains("sqlite")
                        || body_lower.contains("ora-");

                    if is_reflected || has_sql_error {
                        vulnerable_to.push(name.to_string());
                    }
                }
            }
        }

        if !vulnerable_to.is_empty() {
            result.status = OwaspCheckStatus::Fail;
            result.finding = Some(OwaspFinding {
                owasp_id: "API8:2023".to_string(),
                severity: Severity::Critical,
                title: "Potential Injection Vulnerability".to_string(),
                description: "The API may be vulnerable to injection attacks.".to_string(),
                evidence: format!("Potential vulnerabilities detected: {:?}", vulnerable_to),
                remediation: "Use parameterized queries. Sanitize and validate all inputs. Implement WAF rules.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H".to_string()),
                cwe_id: Some("CWE-89".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API9: Improper Assets Management ────────────────────────

    async fn check_improper_assets(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // Probe for deprecated/versioned API endpoints
        let version_paths = [
            "/api/v1/", "/api/v2/", "/api/v3/",
            "/v1/", "/v2/",
            "/api/beta/", "/api/staging/", "/api/internal/", "/api/dev/", "/api/test/",
            "/swagger.json", "/openapi.json", "/api-docs", "/.env",
        ];

        let base = req.target_url.trim_end_matches('/');
        let mut exposed: Vec<String> = Vec::new();

        for path in &version_paths {
            let url = format!("{}{}", base, path);
            if let Ok(resp) = self.client.get(&url).send().await {
                if resp.status().is_success() || resp.status().as_u16() == 301 || resp.status().as_u16() == 302 {
                    exposed.push(format!("{} ({})", path, resp.status().as_u16()));
                }
            }
        }

        if !exposed.is_empty() {
            result.status = OwaspCheckStatus::Warning;
            result.finding = Some(OwaspFinding {
                owasp_id: "API9:2023".to_string(),
                severity: Severity::Warning,
                title: "Improper Asset/Inventory Management".to_string(),
                description: "Deprecated, internal, or undocumented API endpoints are accessible.".to_string(),
                evidence: format!("Accessible paths: {:?}", exposed),
                remediation: "Decommission deprecated API versions. Block access to internal/dev endpoints. Remove swagger.json from production.".to_string(),
                cvss_vector: Some("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N".to_string()),
                cwe_id: Some("CWE-1059".to_string()),
            });
        } else {
            result.status = OwaspCheckStatus::Pass;
        }

        result
    }

    // ── API10: Insufficient Logging ─────────────────────────────

    async fn check_insufficient_logging(&self, req: &OwaspAuditRequest, mut result: OwaspCheckResult) -> OwaspCheckResult {
        // This is primarily a design check — we can probe for indicators
        // e.g., whether error responses include request IDs for traceability
        let url = format!("{}/api/nonexistent-endpoint-for-audit-check", req.target_url.trim_end_matches('/'));

        if let Ok(resp) = self.client.get(&url).send().await {
            let headers = resp.headers();
            let has_request_id = headers.contains_key("x-request-id")
                || headers.contains_key("x-trace-id")
                || headers.contains_key("x-correlation-id");

            if !has_request_id {
                result.status = OwaspCheckStatus::Warning;
                result.finding = Some(OwaspFinding {
                    owasp_id: "API10:2023".to_string(),
                    severity: Severity::Normal,
                    title: "Insufficient Logging & Monitoring Indicators".to_string(),
                    description: "The API does not include request tracing headers, suggesting limited logging capabilities.".to_string(),
                    evidence: "No X-Request-Id, X-Trace-Id, or X-Correlation-Id headers found in error responses.".to_string(),
                    remediation: "Implement request tracing with unique IDs. Set up centralized logging and monitoring alerts.".to_string(),
                    cvss_vector: Some("CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:N/I:L/A:N".to_string()),
                    cwe_id: Some("CWE-778".to_string()),
                });
            } else {
                result.status = OwaspCheckStatus::Pass;
            }
        } else {
            result.status = OwaspCheckStatus::Skipped;
        }

        result
    }

    /// Convert OWASP findings to the standard `Finding` format used in reports.
    pub fn to_report_findings(owasp_findings: &[OwaspFinding]) -> Vec<Finding> {
        owasp_findings.iter().map(|f| {
            Finding {
                severity: f.severity.clone(),
                title: format!("[{}] {}", f.owasp_id, f.title),
                description: f.description.clone(),
                evidence: f.evidence.clone(),
                remediation: f.remediation.clone(),
            }
        }).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_owasp_check_ids() {
        let all = OwaspCheck::all();
        assert_eq!(all.len(), 10);
        assert_eq!(all[0].id(), "API1:2023");
        assert_eq!(all[9].id(), "API10:2023");
    }

    #[test]
    fn test_owasp_reference_urls() {
        for check in OwaspCheck::all() {
            assert!(check.reference_url().starts_with("https://owasp.org/"));
        }
    }

    #[test]
    fn test_all_checks_have_titles() {
        for check in OwaspCheck::all() {
            assert!(!check.title().is_empty());
        }
    }
}
