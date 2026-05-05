#[cfg(test)]
mod tests {
    use crate::payloads::evasion::AdvancedMutator;
    use crate::payloads::templates::TemplateLibrary;

    #[test]
    fn test_double_url_encoding() {
        let input = "admin";
        let mutated = AdvancedMutator::double_url_encode(input);
        // urlencoding::encode doesn't encode ASCII letters,
        // so "admin" stays "admin", then replace('%', "%25") is a no-op.
        // For special chars: '<' -> %3C -> %253C
        let special = AdvancedMutator::double_url_encode("<");
        assert!(special.contains("%25"), "Special chars should be double-encoded: {}", special);
    }

    #[test]
    fn test_random_casing() {
        let input = "select";
        let mutated = AdvancedMutator::random_case(input);
        assert_eq!(mutated.to_lowercase(), "select");
        // Verify it's not all lowercase (with high probability)
        assert_ne!(mutated, "select");
    }

    #[test]
    fn test_sql_junk_comments() {
        let input = "UNION SELECT";
        let mutated = AdvancedMutator::sql_junk_comments(input);
        assert!(mutated.contains("UNION"));
        assert!(mutated.contains("SELECT"));
        // Should contain the original words and be at least the original length
        assert!(mutated.len() >= 12);
    }

    #[test]
    fn test_template_coverage() {
        let templates = TemplateLibrary::get_all();
        assert!(templates.len() > 10);
        
        let categories: Vec<_> = templates.iter().map(|t| t.category.clone()).collect();
        assert!(categories.contains(&crate::payloads::templates::PayloadCategory::SQLInjection));
        assert!(categories.contains(&crate::payloads::templates::PayloadCategory::CrossSiteScripting));
    }
}
