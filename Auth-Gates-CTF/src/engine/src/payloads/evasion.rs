use rand::Rng;
use rand::seq::SliceRandom;

pub struct AdvancedMutator;

impl AdvancedMutator {
    /// Applies double URL encoding
    pub fn double_url_encode(s: &str) -> String {
        let first = urlencoding::encode(s).to_string();
        first.replace('%', "%25")
    }

    /// Randomizes the casing of alphabetic characters
    pub fn random_case(s: &str) -> String {
        let mut rng = rand::thread_rng();
        s.chars().map(|c| {
            if rng.gen_bool(0.5) {
                c.to_uppercase().next().unwrap()
            } else {
                c.to_lowercase().next().unwrap()
            }
        }).collect()
    }

    /// Injects random junk comments into SQL-like payloads
    pub fn sql_junk_comments(s: &str) -> String {
        let mut rng = rand::thread_rng();
        let junk_comments = vec!["/**/", "/*payload*/", "/*!50000select*/", "/**/"];
        let mut result = String::new();
        
        for word in s.split_whitespace() {
            result.push_str(word);
            if rng.gen_bool(0.3) {
                if let Some(comment) = junk_comments.choose(&mut rng) {
                    result.push_str(comment);
                }
            }
            result.push(' ');
        }
        result.trim().to_string()
    }

    /// Adds a random cache-busting parameter to the URL
    pub fn add_junk_param(url: &str) -> String {
        let mut rng = rand::thread_rng();
        let junk_id: u32 = rng.gen_range(1000..9999);
        if url.contains('?') {
            format!("{}&_cb={}", url, junk_id)
        } else {
            format!("{}?_cb={}", url, junk_id)
        }
    }

    /// Replaces spaces with pluses or obfuscated characters
    pub fn obfuscate_spaces(s: &str) -> String {
        s.replace(' ', "+")
    }

    /// Wraps XSS payloads in multiple encoding layers
    pub fn wrap_html_entities(s: &str) -> String {
        s.chars().map(|c| format!("&#x{:02x};", c as u32)).collect()
    }
}
