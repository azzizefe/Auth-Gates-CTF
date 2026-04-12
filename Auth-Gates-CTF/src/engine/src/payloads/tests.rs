#[cfg(test)]
mod tests {
    use crate::payloads::evasion::AdvancedMutator;
    use crate::payloads::templates::TemplateLibrary;

    #[test]
    fn test_double_url_encoding() {
        let input = "admin";
        let mutated = AdvancedMutator::double_url_encode(input);
        // 'a' -> %61 -> %2561
        assert_eq!(mutated, "%2561dmin");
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
        // Should contain some comment pattern or different spacing
        assert!(mutated.len() > 12);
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
