use std::collections::HashMap;
use rand::Rng;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub enum EvasionTechnique {
    HeaderCaseVariation,
    UnicodeEncoding,
    NullByteInjection,
    PathFuzzing,
}

pub struct PayloadMutator;

impl PayloadMutator {
    pub fn mutate_headers(headers: &HashMap<String, String>) -> HashMap<String, String> {
        let mut new_headers = HashMap::new();
        let mut rng = rand::thread_rng();

        for (k, v) in headers {
            // Randomly change case of header keys
            let mutated_key = if rng.gen_bool(0.5) {
                k.chars().map(|c| {
                    if rng.gen_bool(0.5) {
                        c.to_uppercase().next().unwrap()
                    } else {
                        c.to_lowercase().next().unwrap()
                    }
                }).collect()
            } else {
                k.clone()
            };
            new_headers.insert(mutated_key, v.clone());
        }
        new_headers
    }

    pub fn unicode_encode(s: &str) -> String {
        s.chars().map(|c| {
            if c.is_alphanumeric() {
                format!("%u00{:02x}", c as u32)
            } else {
                c.to_string()
            }
        }).collect()
    }

    pub fn inject_null_byte(s: &str) -> String {
        let mut rng = rand::thread_rng();
        let mut result = s.to_string();
        if !result.is_empty() {
            let pos = rng.gen_range(0..result.len());
            result.insert_str(pos, "%00");
        }
        result
    }

    pub fn apply_evasion(url: &str, body: Option<String>, technique: &EvasionTechnique) -> (String, Option<String>) {
        match technique {
            EvasionTechnique::UnicodeEncoding => {
                // Encode the path query params or body
                (url.to_string(), body.map(|b| Self::unicode_encode(&b)))
            }
            EvasionTechnique::NullByteInjection => {
                (url.to_string(), body.map(|b| Self::inject_null_byte(&b)))
            }
            EvasionTechnique::HeaderCaseVariation => {
                // Handled in headers mutation specifically
                (url.to_string(), body)
            }
            EvasionTechnique::PathFuzzing => {
                let mut new_url = url.to_string();
                if new_url.contains('?') {
                     new_url = new_url.replace('?', "/%00?");
                }
                (new_url, body)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_unicode_encode() {
        let input = "admin";
        let output = PayloadMutator::unicode_encode(input);
        assert!(output.contains("%u0061")); // 'a'
    }
}
