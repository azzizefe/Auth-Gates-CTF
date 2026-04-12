use std::net::{IpAddr, ToSocketAddrs};
use url::Url;
use ipnet::IpNet;
use crate::config;

/// Validates if a target URL is legal for engagement.
/// Enforces SSRF protection by checking against private IP ranges.
pub fn is_legal_target(url_str: &str) -> Result<(), String> {
    let settings = config::get_settings();
    
    let url = Url::parse(url_str).map_err(|e| format!("Invalid URL: {}", e))?;
    
    // 1. Scheme Check
    match url.scheme() {
        "http" | "https" | "ws" | "wss" => {},
        _ => return Err(format!("Unsupported protocol scheme: {}", url.scheme())),
    }

    // 2. Hostname Check
    let host = url.host_str().ok_or("URL must have a host")?;
    
    // If private IPs are allowed (Lab Mode), skip further checks
    if settings.security.allow_private_ips {
        return Ok(());
    }

    // 3. SSRF Protection: Resolve and check IPs
    let addr_str = if let Some(p) = url.port() {
        format!("{}:{}", host, p)
    } else {
        match url.scheme() {
            "https" | "wss" => format!("{}:443", host),
            _ => format!("{}:80", host),
        }
    };

    // Note: Synchronous resolution for the validator is okay as it's called during request admission
    if let Ok(addrs) = addr_str.to_socket_addrs() {
        for addr in addrs {
            if is_private_ip(addr.ip()) {
                return Err(format!("Engagement blocked: Target resolves to restricted internal IP ({})", addr.ip()));
            }
        }
    } else {
        // If we can't resolve it, we might want to block it depending on strictness
        // For now, if host is literally an IP, we check it directly
        if let Ok(ip) = host.parse::<IpAddr>() {
            if is_private_ip(ip) {
                return Err(format!("Engagement blocked: Target is a restricted internal IP ({})", ip));
            }
        }
    }

    Ok(())
}

/// Checks if an IP resides within a private or restricted subnet.
pub fn is_private_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => {
            v4.is_loopback() || v4.is_private() || v4.is_link_local() || v4.is_multicast() || v4.is_broadcast() || v4.is_documentation() || v4.is_unspecified()
        },
        IpAddr::V6(v6) => {
            v6.is_loopback() || v6.is_multicast() || v6.is_unspecified() || 
            // Check for Unique Local Addresses (fc00::/7)
            (v6.segments()[0] & 0xfe00) == 0xfc00
        }
    }
}

pub fn validate_target_url(url: &str) -> Result<(), validator::ValidationError> {
    is_legal_target(url).map_err(|e| {
        let mut err = validator::ValidationError::new("ssrf_protection");
        err.message = Some(e.into());
        err
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_is_private_ip() {
        assert!(is_private_ip("127.0.0.1".parse().unwrap()));
        assert!(is_private_ip("10.0.0.1".parse().unwrap()));
        assert!(is_private_ip("192.168.1.1".parse().unwrap()));
        assert!(is_private_ip("172.16.0.1".parse().unwrap()));
        assert!(is_private_ip("::1".parse().unwrap()));
        assert!(is_private_ip("fc00::1".parse().unwrap()));
        
        assert!(!is_private_ip("8.8.8.8".parse().unwrap()));
        assert!(!is_private_ip("1.1.1.1".parse().unwrap()));
        assert!(!is_private_ip("2606:4700:4700::1111".parse().unwrap()));
    }

    #[test]
    fn test_is_legal_target_schemes() {
        assert!(is_legal_target("http://google.com").is_ok());
        assert!(is_legal_target("https://google.com").is_ok());
        assert!(is_legal_target("ws://echo.websocket.org").is_ok());
        assert!(is_legal_target("wss://echo.websocket.org").is_ok());
        
        assert!(is_legal_target("ftp://google.com").is_err());
        assert!(is_legal_target("file:///etc/passwd").is_err());
        assert!(is_legal_target("gopher://server").is_err());
    }

    #[test]
    fn test_ssrf_protection_basics() {
        // Standard SSRF block
        assert!(is_legal_target("http://127.0.0.1").is_err());
        assert!(is_legal_target("http://localhost").is_err());
        assert!(is_legal_target("http://10.0.0.1").is_err());
        
        // Nested / Ported SSRF
        assert!(is_legal_target("http://127.0.0.1:22").is_err());
        assert!(is_legal_target("http://[::1]").is_err());
    }
}
