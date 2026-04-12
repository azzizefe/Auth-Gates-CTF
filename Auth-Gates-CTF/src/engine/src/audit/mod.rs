//! Security Audit Methodology Module
//!
//! Provides OWASP API Security Top 10 compliance checks, CVSS 3.1 scoring,
//! and a built-in vulnerability knowledge base for automated finding enrichment.

pub mod owasp;
pub mod cvss;
pub mod vuln_db;
