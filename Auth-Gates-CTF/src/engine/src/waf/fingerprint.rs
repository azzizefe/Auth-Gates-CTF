use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Known WAF / CDN providers.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum WafProvider {
    Cloudflare,
    Akamai,
    AwsWaf,
    Imperva,
    Sucuri,
    Fastly,
    VercelEdge,
    NginxWaf,
    ModSecurity,
    Unknown,
}

impl std::fmt::Display for WafProvider {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            WafProvider::Cloudflare => write!(f, "Cloudflare"),
            WafProvider::Akamai => write!(f, "Akamai"),
            WafProvider::AwsWaf => write!(f, "AWS WAF"),
            WafProvider::Imperva => write!(f, "Imperva/Incapsula"),
            WafProvider::Sucuri => write!(f, "Sucuri"),
            WafProvider::Fastly => write!(f, "Fastly"),
            WafProvider::VercelEdge => write!(f, "Vercel Edge"),
            WafProvider::NginxWaf => write!(f, "Nginx WAF"),
            WafProvider::ModSecurity => write!(f, "ModSecurity"),
            WafProvider::Unknown => write!(f, "Unknown"),
        }
    }
}

/// A fingerprint signature: header name (case-insensitive) and optional value pattern.
struct Signature {
    header: &'static str,
    value_contains: Option<&'static str>,
}

/// The result of a WAF fingerprinting scan.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FingerprintResult {
    pub provider: Option<WafProvider>,
    pub confidence: f64,
    pub matched_headers: Vec<String>,
    pub all_providers_checked: Vec<ProviderMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProviderMatch {
    pub provider: WafProvider,
    pub confidence: f64,
    pub matched: Vec<String>,
}

/// Stores all response headers for analysis.
#[derive(Debug, Clone)]
pub struct HeaderFingerprint {
    pub headers: HashMap<String, String>,
    pub server: Option<String>,
}

impl HeaderFingerprint {
    /// Build from a reqwest response header map.
    pub fn from_headers(headers: &reqwest::header::HeaderMap) -> Self {
        let mut map = HashMap::new();
        let mut server = None;

        for (k, v) in headers {
            let key = k.as_str().to_lowercase();
            let val = v.to_str().unwrap_or("").to_string();
            if key == "server" {
                server = Some(val.clone());
            }
            map.insert(key, val);
        }

        Self { headers: map, server }
    }

    /// Run the fingerprint analysis against all known providers.
    pub fn fingerprint(&self) -> FingerprintResult {
        let providers = get_signature_database();
        let mut all_matches: Vec<ProviderMatch> = Vec::new();
        let mut best_provider: Option<WafProvider> = None;
        let mut best_confidence = 0.0f64;

        for (provider, signatures) in &providers {
            let mut matched = Vec::new();

            for sig in signatures {
                let header_lower = sig.header.to_lowercase();
                if let Some(val) = self.headers.get(&header_lower) {
                    if let Some(pattern) = sig.value_contains {
                        if val.to_lowercase().contains(&pattern.to_lowercase()) {
                            matched.push(format!("{}: {}", sig.header, val));
                        }
                    } else {
                        // Header presence alone is a match
                        matched.push(format!("{}: {}", sig.header, val));
                    }
                }
            }

            let confidence = if signatures.is_empty() {
                0.0
            } else {
                matched.len() as f64 / signatures.len() as f64
            };

            if confidence > best_confidence {
                best_confidence = confidence;
                best_provider = Some(provider.clone());
            }

            all_matches.push(ProviderMatch {
                provider: provider.clone(),
                confidence,
                matched,
            });
        }

        // Also check Server header for hidden signatures
        if let Some(ref server) = self.server {
            let s = server.to_lowercase();
            if s.contains("cloudflare") && best_confidence < 0.5 {
                best_provider = Some(WafProvider::Cloudflare);
                best_confidence = 0.6;
            } else if s.contains("akamai") && best_confidence < 0.5 {
                best_provider = Some(WafProvider::Akamai);
                best_confidence = 0.5;
            }
        }

        // Only report a provider if confidence is above threshold
        let provider = if best_confidence >= 0.2 {
            best_provider
        } else {
            None
        };

        let matched_headers: Vec<String> = all_matches.iter()
            .flat_map(|m| m.matched.clone())
            .collect();

        FingerprintResult {
            provider,
            confidence: best_confidence,
            matched_headers,
            all_providers_checked: all_matches,
        }
    }
}

/// Returns the full signature database for all supported WAF providers.
fn get_signature_database() -> Vec<(WafProvider, Vec<Signature>)> {
    vec![
        (WafProvider::Cloudflare, vec![
            Signature { header: "CF-Ray", value_contains: None },
            Signature { header: "CF-Cache-Status", value_contains: None },
            Signature { header: "CF-Request-ID", value_contains: None },
            Signature { header: "Server", value_contains: Some("cloudflare") },
        ]),
        (WafProvider::Akamai, vec![
            Signature { header: "Akamai-Cache-Status", value_contains: None },
            Signature { header: "X-Check-Cacheable", value_contains: None },
            Signature { header: "X-Serial", value_contains: None },
            Signature { header: "X-Akamai-Transformed", value_contains: None },
        ]),
        (WafProvider::AwsWaf, vec![
            Signature { header: "X-Amzn-Waf-Action", value_contains: None },
            Signature { header: "x-amz-apigw-id", value_contains: None },
            Signature { header: "x-amzn-requestid", value_contains: None },
            Signature { header: "X-Amz-Cf-Id", value_contains: None },
        ]),
        (WafProvider::Imperva, vec![
            Signature { header: "X-Iinfo", value_contains: None },
            Signature { header: "X-CDN", value_contains: Some("incapsula") },
            Signature { header: "Set-Cookie", value_contains: Some("visid_incap_") },
            Signature { header: "Set-Cookie", value_contains: Some("incap_ses_") },
        ]),
        (WafProvider::Sucuri, vec![
            Signature { header: "X-Sucuri-ID", value_contains: None },
            Signature { header: "X-Sucuri-Cache", value_contains: None },
            Signature { header: "Server", value_contains: Some("sucuri") },
        ]),
        (WafProvider::Fastly, vec![
            Signature { header: "X-Served-By", value_contains: None },
            Signature { header: "X-Cache", value_contains: None },
            Signature { header: "X-Cache-Hits", value_contains: None },
            Signature { header: "Fastly-Debug-Digest", value_contains: None },
        ]),
        (WafProvider::VercelEdge, vec![
            Signature { header: "x-vercel-id", value_contains: None },
            Signature { header: "x-vercel-cache", value_contains: None },
            Signature { header: "Server", value_contains: Some("vercel") },
        ]),
        (WafProvider::NginxWaf, vec![
            Signature { header: "X-NginX-Proxy", value_contains: None },
            Signature { header: "Server", value_contains: Some("nginx") },
        ]),
        (WafProvider::ModSecurity, vec![
            Signature { header: "X-Mod-Pagespeed", value_contains: None },
            Signature { header: "Server", value_contains: Some("mod_security") },
        ]),
    ]
}
