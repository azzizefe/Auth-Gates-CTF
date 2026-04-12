#[cfg(test)]
mod tests {
    use crate::replay::token::{TokenExtractor, TokenType, TokenStore, decode_jwt_simple};
    use std::collections::HashMap;

    #[test]
    fn test_bearer_token_extraction() {
        let mut headers = HashMap::new();
        headers.insert("Authorization".to_string(), "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c".to_string());
        
        let tokens = TokenExtractor::from_headers("http://test.com", &headers);
        assert_eq!(tokens.len(), 1);
        assert_eq!(tokens[0].token_type, TokenType::Bearer);
        assert!(tokens[0].raw.contains("eyJh"));
    }

    #[test]
    fn test_cookie_extraction() {
        let mut headers = HashMap::new();
        headers.insert("Cookie".to_string(), "session_id=abc123456789".to_string());
        
        let tokens = TokenExtractor::from_headers("http://test.com", &headers);
        assert_eq!(tokens.len(), 1);
        assert_eq!(tokens[0].token_type, TokenType::Cookie);
        assert_eq!(tokens[0].raw, "session_id=abc123456789");
    }

    #[test]
    fn test_jwt_decoding() {
        let token = "header.eyJzdWIiOiIxMjM0NSIsImV4cCI6MTIzfQ.signature";
        let payload = decode_jwt_simple(token).expect("Failed to decode valid JWT");
        assert_eq!(payload.sub, Some("12345".to_string()));
        assert_eq!(payload.exp, Some(123));
    }

    #[test]
    fn test_token_store_deduplication() {
        let mut store = TokenStore::new(5);
        let now = chrono::Utc::now();
        
        let token1 = crate::replay::token::CapturedToken {
            id: "1".into(),
            raw: "token-x".into(),
            token_type: TokenType::Bearer,
            captured_at: now,
            source_url: "url".into(),
            headers: HashMap::new(),
            jwt_payload: None,
        };
        
        let token2 = token1.clone();
        
        store.add(token1);
        store.add(token2);
        
        assert_eq!(store.get_all().len(), 1, "Duplicate tokens should not be added");
    }
}
