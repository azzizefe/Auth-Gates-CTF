//! CVSS v3.1 Base Score Calculator
//!
//! Implements the official CVSS 3.1 specification for computing base scores
//! from the eight base metric values. Used to assign standardized severity
//! scores to every finding produced by the engine.

use serde::{Deserialize, Serialize};

// ─── CVSS 3.1 Metric Enums ─────────────────────────────────────

/// Attack Vector — How the vulnerability is exploited.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AttackVector {
    /// Exploitable from the network (remote).
    Network,
    /// Exploitable from an adjacent network.
    Adjacent,
    /// Requires local access.
    Local,
    /// Requires physical access.
    Physical,
}

/// Attack Complexity — Conditions beyond the attacker's control.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AttackComplexity {
    /// No special conditions required.
    Low,
    /// Specialized conditions must exist.
    High,
}

/// Privileges Required — Level of privileges an attacker must possess.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum PrivilegesRequired {
    /// No privileges required.
    None,
    /// Low-level privileges (basic user).
    Low,
    /// High-level privileges (admin).
    High,
}

/// User Interaction — Whether a human user must participate.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum UserInteraction {
    /// No user interaction needed.
    None,
    /// User must perform some action.
    Required,
}

/// Scope — Whether the vulnerability can affect resources beyond its scope.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum Scope {
    /// Impact is limited to the vulnerable component.
    Unchanged,
    /// Impacts resources beyond the vulnerable component.
    Changed,
}

/// Impact metric — Degree of impact on Confidentiality, Integrity, or Availability.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum Impact {
    /// No impact.
    None,
    /// Partial impact.
    Low,
    /// Total impact.
    High,
}

// ─── CVSS Metrics Struct ────────────────────────────────────────

/// All eight base metrics needed for a CVSS 3.1 base score calculation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CvssMetrics {
    pub attack_vector: AttackVector,
    pub attack_complexity: AttackComplexity,
    pub privileges_required: PrivilegesRequired,
    pub user_interaction: UserInteraction,
    pub scope: Scope,
    pub confidentiality: Impact,
    pub integrity: Impact,
    pub availability: Impact,
}

/// Complete CVSS calculation result.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CvssResult {
    /// The numeric base score (0.0 – 10.0).
    pub score: f64,
    /// Qualitative severity rating.
    pub severity_label: String,
    /// CVSS vector string (e.g. "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H").
    pub vector_string: String,
    /// CSS color class for UI rendering.
    pub color: String,
}

// ─── CVSS Calculator ────────────────────────────────────────────

pub struct CvssCalculator;

impl CvssCalculator {
    /// Calculate the CVSS 3.1 base score from the provided metrics.
    ///
    /// Follows the official CVSS 3.1 specification:
    /// <https://www.first.org/cvss/v3.1/specification-document>
    pub fn calculate(metrics: &CvssMetrics) -> f64 {
        let iss = Self::impact_sub_score(metrics);
        let impact = Self::impact_score(iss, &metrics.scope);
        let exploitability = Self::exploitability_score(metrics);

        if impact <= 0.0 {
            return 0.0;
        }

        match metrics.scope {
            Scope::Unchanged => Self::round_up(f64::min(impact + exploitability, 10.0)),
            Scope::Changed => Self::round_up(f64::min(1.08 * (impact + exploitability), 10.0)),
        }
    }

    /// Full calculation returning the score, severity label, vector string, and color.
    pub fn calculate_full(metrics: &CvssMetrics) -> CvssResult {
        let score = Self::calculate(metrics);
        let severity_label = Self::severity_label(score).to_string();
        let color = Self::severity_color(score).to_string();
        let vector_string = Self::to_vector_string(metrics);

        CvssResult {
            score,
            severity_label,
            vector_string,
            color,
        }
    }

    /// Parse a CVSS vector string into metrics.
    pub fn from_vector_string(vector: &str) -> Option<CvssMetrics> {
        // Expected format: CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
        let parts: std::collections::HashMap<&str, &str> = vector
            .split('/')
            .filter_map(|s| {
                let kv: Vec<&str> = s.split(':').collect();
                if kv.len() == 2 { Some((kv[0], kv[1])) } else { None }
            })
            .collect();

        Some(CvssMetrics {
            attack_vector: match *parts.get("AV")? {
                "N" => AttackVector::Network,
                "A" => AttackVector::Adjacent,
                "L" => AttackVector::Local,
                "P" => AttackVector::Physical,
                _ => return None,
            },
            attack_complexity: match *parts.get("AC")? {
                "L" => AttackComplexity::Low,
                "H" => AttackComplexity::High,
                _ => return None,
            },
            privileges_required: match *parts.get("PR")? {
                "N" => PrivilegesRequired::None,
                "L" => PrivilegesRequired::Low,
                "H" => PrivilegesRequired::High,
                _ => return None,
            },
            user_interaction: match *parts.get("UI")? {
                "N" => UserInteraction::None,
                "R" => UserInteraction::Required,
                _ => return None,
            },
            scope: match *parts.get("S")? {
                "U" => Scope::Unchanged,
                "C" => Scope::Changed,
                _ => return None,
            },
            confidentiality: match *parts.get("C")? {
                "N" => Impact::None,
                "L" => Impact::Low,
                "H" => Impact::High,
                _ => return None,
            },
            integrity: match *parts.get("I")? {
                "N" => Impact::None,
                "L" => Impact::Low,
                "H" => Impact::High,
                _ => return None,
            },
            availability: match *parts.get("A")? {
                "N" => Impact::None,
                "L" => Impact::Low,
                "H" => Impact::High,
                _ => return None,
            },
        })
    }

    // ── Internal scoring functions ───────────────────────────────

    fn impact_sub_score(m: &CvssMetrics) -> f64 {
        let c = Self::impact_value(&m.confidentiality);
        let i = Self::impact_value(&m.integrity);
        let a = Self::impact_value(&m.availability);
        1.0 - ((1.0 - c) * (1.0 - i) * (1.0 - a))
    }

    fn impact_score(iss: f64, scope: &Scope) -> f64 {
        match scope {
            Scope::Unchanged => 6.42 * iss,
            Scope::Changed => 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02).powf(15.0),
        }
    }

    fn exploitability_score(m: &CvssMetrics) -> f64 {
        let av = Self::attack_vector_value(&m.attack_vector);
        let ac = Self::attack_complexity_value(&m.attack_complexity);
        let pr = Self::privileges_required_value(&m.privileges_required, &m.scope);
        let ui = Self::user_interaction_value(&m.user_interaction);
        8.22 * av * ac * pr * ui
    }

    fn attack_vector_value(av: &AttackVector) -> f64 {
        match av {
            AttackVector::Network => 0.85,
            AttackVector::Adjacent => 0.62,
            AttackVector::Local => 0.55,
            AttackVector::Physical => 0.20,
        }
    }

    fn attack_complexity_value(ac: &AttackComplexity) -> f64 {
        match ac {
            AttackComplexity::Low => 0.77,
            AttackComplexity::High => 0.44,
        }
    }

    fn privileges_required_value(pr: &PrivilegesRequired, scope: &Scope) -> f64 {
        match (pr, scope) {
            (PrivilegesRequired::None, _) => 0.85,
            (PrivilegesRequired::Low, Scope::Unchanged) => 0.62,
            (PrivilegesRequired::Low, Scope::Changed) => 0.68,
            (PrivilegesRequired::High, Scope::Unchanged) => 0.27,
            (PrivilegesRequired::High, Scope::Changed) => 0.50,
        }
    }

    fn user_interaction_value(ui: &UserInteraction) -> f64 {
        match ui {
            UserInteraction::None => 0.85,
            UserInteraction::Required => 0.62,
        }
    }

    fn impact_value(impact: &Impact) -> f64 {
        match impact {
            Impact::None => 0.0,
            Impact::Low => 0.22,
            Impact::High => 0.56,
        }
    }

    /// CVSS 3.1 specifies a specific rounding function: "round up to 1 decimal place".
    fn round_up(value: f64) -> f64 {
        let shifted = (value * 10.0).ceil();
        shifted / 10.0
    }

    /// Qualitative severity label per CVSS 3.1 specification.
    pub fn severity_label(score: f64) -> &'static str {
        match score {
            s if s == 0.0 => "None",
            s if s < 4.0 => "Low",
            s if s < 7.0 => "Medium",
            s if s < 9.0 => "High",
            _ => "Critical",
        }
    }

    /// CSS color for severity visualization.
    pub fn severity_color(score: f64) -> &'static str {
        match score {
            s if s == 0.0 => "#6b7280", // gray
            s if s < 4.0 => "#22c55e",  // green
            s if s < 7.0 => "#eab308",  // yellow
            s if s < 9.0 => "#f97316",  // orange
            _ => "#ef4444",             // red
        }
    }

    /// Build the standard CVSS vector string representation.
    pub fn to_vector_string(m: &CvssMetrics) -> String {
        format!(
            "CVSS:3.1/AV:{}/AC:{}/PR:{}/UI:{}/S:{}/C:{}/I:{}/A:{}",
            match m.attack_vector { AttackVector::Network => "N", AttackVector::Adjacent => "A", AttackVector::Local => "L", AttackVector::Physical => "P" },
            match m.attack_complexity { AttackComplexity::Low => "L", AttackComplexity::High => "H" },
            match m.privileges_required { PrivilegesRequired::None => "N", PrivilegesRequired::Low => "L", PrivilegesRequired::High => "H" },
            match m.user_interaction { UserInteraction::None => "N", UserInteraction::Required => "R" },
            match m.scope { Scope::Unchanged => "U", Scope::Changed => "C" },
            match m.confidentiality { Impact::None => "N", Impact::Low => "L", Impact::High => "H" },
            match m.integrity { Impact::None => "N", Impact::Low => "L", Impact::High => "H" },
            match m.availability { Impact::None => "N", Impact::Low => "L", Impact::High => "H" },
        )
    }
}

// ─── Tests ──────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_critical_cvss_score() {
        // CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H → 9.8
        let metrics = CvssMetrics {
            attack_vector: AttackVector::Network,
            attack_complexity: AttackComplexity::Low,
            privileges_required: PrivilegesRequired::None,
            user_interaction: UserInteraction::None,
            scope: Scope::Unchanged,
            confidentiality: Impact::High,
            integrity: Impact::High,
            availability: Impact::High,
        };
        let score = CvssCalculator::calculate(&metrics);
        assert!((score - 9.8).abs() < 0.1, "Expected ~9.8 but got {}", score);
        assert_eq!(CvssCalculator::severity_label(score), "Critical");
    }

    #[test]
    fn test_medium_cvss_score() {
        // CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:L/A:N → ~5.4
        let metrics = CvssMetrics {
            attack_vector: AttackVector::Network,
            attack_complexity: AttackComplexity::Low,
            privileges_required: PrivilegesRequired::Low,
            user_interaction: UserInteraction::None,
            scope: Scope::Unchanged,
            confidentiality: Impact::Low,
            integrity: Impact::Low,
            availability: Impact::None,
        };
        let score = CvssCalculator::calculate(&metrics);
        assert!(score >= 4.0 && score < 7.0, "Expected medium but got {}", score);
        assert_eq!(CvssCalculator::severity_label(score), "Medium");
    }

    #[test]
    fn test_no_impact_returns_zero() {
        let metrics = CvssMetrics {
            attack_vector: AttackVector::Network,
            attack_complexity: AttackComplexity::Low,
            privileges_required: PrivilegesRequired::None,
            user_interaction: UserInteraction::None,
            scope: Scope::Unchanged,
            confidentiality: Impact::None,
            integrity: Impact::None,
            availability: Impact::None,
        };
        let score = CvssCalculator::calculate(&metrics);
        assert_eq!(score, 0.0);
    }

    #[test]
    fn test_vector_string_round_trip() {
        let vector = "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H";
        let metrics = CvssCalculator::from_vector_string(vector).unwrap();
        let regenerated = CvssCalculator::to_vector_string(&metrics);
        assert_eq!(vector, regenerated);
    }

    #[test]
    fn test_severity_colors() {
        assert_eq!(CvssCalculator::severity_color(0.0), "#6b7280");
        assert_eq!(CvssCalculator::severity_color(3.5), "#22c55e");
        assert_eq!(CvssCalculator::severity_color(5.5), "#eab308");
        assert_eq!(CvssCalculator::severity_color(8.0), "#f97316");
        assert_eq!(CvssCalculator::severity_color(9.5), "#ef4444");
    }

    #[test]
    fn test_changed_scope_score() {
        // CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H → 10.0
        let metrics = CvssMetrics {
            attack_vector: AttackVector::Network,
            attack_complexity: AttackComplexity::Low,
            privileges_required: PrivilegesRequired::None,
            user_interaction: UserInteraction::None,
            scope: Scope::Changed,
            confidentiality: Impact::High,
            integrity: Impact::High,
            availability: Impact::High,
        };
        let score = CvssCalculator::calculate(&metrics);
        assert!((score - 10.0).abs() < 0.1, "Expected 10.0 but got {}", score);
    }
}
