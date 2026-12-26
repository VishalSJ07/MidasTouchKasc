use axum::http::HeaderMap;
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use hmac::{Hmac, Mac};
use percent_encoding::percent_decode_str;
use rand::RngCore;
use scrypt::{scrypt, Params};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use subtle::ConstantTimeEq;

type HmacSha256 = Hmac<Sha256>;

pub const SESSION_TTL_SECS: i64 = 12 * 60 * 60;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdminAuthRecord {
    pub algorithm: String,
    pub salt: String,
    pub hash: String,
    #[serde(rename = "sessionSecret")]
    pub session_secret: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct SessionPayload {
    role: String,
    exp: i64,
    nonce: String,
}

/// Verifies a passcode against Node's `crypto.scryptSync(passcode, saltUtf8, 64)` output
/// (default parameters: N=16384 [log_n=14], r=8, p=1, dkLen=64).
pub fn verify_admin_passcode(candidate: &str, record: &AdminAuthRecord) -> bool {
    if candidate.is_empty() || record.salt.is_empty() || record.hash.is_empty() {
        return false;
    }
    let Ok(stored) = hex::decode(&record.hash) else {
        return false;
    };
    let Ok(params) = Params::new(14, 8, 1, 64) else {
        return false;
    };
    let mut derived = vec![0u8; 64];
    if scrypt(candidate.as_bytes(), record.salt.as_bytes(), &params, &mut derived).is_err() {
        return false;
    }
    if derived.len() != stored.len() {
        return false;
    }
    derived.ct_eq(&stored).into()
}

pub fn create_admin_session_token(session_secret: &str) -> String {
    let mut nonce_bytes = [0u8; 8];
    rand::thread_rng().fill_bytes(&mut nonce_bytes);
    let now_ms = chrono::Utc::now().timestamp_millis();
    let payload_obj = SessionPayload {
        role: "admin".to_string(),
        exp: now_ms + SESSION_TTL_SECS * 1000,
        nonce: hex::encode(nonce_bytes),
    };
    let payload_json = serde_json::to_vec(&payload_obj).unwrap_or_default();
    let payload_b64 = URL_SAFE_NO_PAD.encode(&payload_json);

    let mut mac = HmacSha256::new_from_slice(session_secret.as_bytes())
        .expect("HMAC accepts keys of any length");
    mac.update(payload_b64.as_bytes());
    let sig_b64 = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());

    format!("{payload_b64}.{sig_b64}")
}

pub fn verify_admin_session_token(token: &str, session_secret: &str) -> bool {
    if token.is_empty() || session_secret.is_empty() {
        return false;
    }
    let Some(dot_idx) = token.find('.') else {
        return false;
    };
    if dot_idx == 0 {
        return false;
    }
    let payload = &token[..dot_idx];
    let sig = &token[dot_idx + 1..];

    let Ok(mut mac) = HmacSha256::new_from_slice(session_secret.as_bytes()) else {
        return false;
    };
    mac.update(payload.as_bytes());
    let expected_sig = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());

    let sig_bytes = sig.as_bytes();
    let exp_bytes = expected_sig.as_bytes();
    if sig_bytes.len() != exp_bytes.len() || sig_bytes.ct_eq(exp_bytes).unwrap_u8() != 1 {
        return false;
    }

    let Ok(decoded) = URL_SAFE_NO_PAD.decode(payload) else {
        return false;
    };
    let Ok(parsed) = serde_json::from_slice::<SessionPayload>(&decoded) else {
        return false;
    };
    let now_ms = chrono::Utc::now().timestamp_millis();
    parsed.role == "admin" && parsed.exp > now_ms
}

pub fn extract_admin_token(headers: &HeaderMap) -> Option<String> {
    if let Some(auth_header) = headers.get("authorization").and_then(|v| v.to_str().ok()) {
        if let Some(stripped) = auth_header.strip_prefix("Bearer ") {
            let trimmed = stripped.trim();
            if !trimmed.is_empty() {
                return Some(trimmed.to_string());
            }
        }
    }
    if let Some(cookie_header) = headers.get("cookie").and_then(|v| v.to_str().ok()) {
        for part in cookie_header.split(';') {
            if let Some((k, v)) = part.split_once('=') {
                if k.trim() == "midas_admin_session" {
                    let decoded = percent_decode_str(v.trim()).decode_utf8_lossy().to_string();
                    if !decoded.is_empty() {
                        return Some(decoded);
                    }
                }
            }
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_session_token() {
        let secret = "test-secret-value-123456";
        let token = create_admin_session_token(secret);
        assert!(verify_admin_session_token(&token, secret));
        assert!(!verify_admin_session_token(&token, "wrong-secret"));
        assert!(!verify_admin_session_token("bad.token", secret));
    }

    #[test]
    fn scrypt_matches_node_default_params() {
        let mut out = [0u8; 64];
        let params = Params::new(14, 8, 1, 64).unwrap();
        scrypt(b"MyTestPass!", b"abcdef1234567890", &params, &mut out).unwrap();
        assert!(hex::encode(out).starts_with("593197349c192c00"));
    }
}
