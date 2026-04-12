use crate::report::AuditReport;
use crate::storage::scan_history::ScanRecord;
use crate::storage::targets::Target;
use crate::storage::json_repo::JsonFileRepository;
use std::sync::Arc;

pub type ScanRepository = JsonFileRepository<ScanRecord>;
pub type ReportRepository = JsonFileRepository<AuditReport>;
pub type TargetRepository = JsonFileRepository<Target>;

pub struct Repositories {
    pub scans: Arc<ScanRepository>,
    pub reports: Arc<ReportRepository>,
    pub targets: Arc<TargetRepository>,
}

impl Repositories {
    pub fn new() -> Self {
        Self {
            scans: Arc::new(JsonFileRepository::new("scans")),
            reports: Arc::new(JsonFileRepository::new("reports")),
            targets: Arc::new(JsonFileRepository::new("src/configs/targets")),
        }
    }
}

impl Default for Repositories {
    fn default() -> Self {
        Self::new()
    }
}
