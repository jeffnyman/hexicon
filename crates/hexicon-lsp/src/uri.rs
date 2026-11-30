//! Files as the editor names them, by URI, and as the compiler does, by
//! path.
//!
//! A file on disk is a `file:` URI. A file of a library built into the
//! program, which the compiler names `<hexicon>/hexad/thing.hxn`, is
//! `hexicon:/hexad/thing.hxn`, and the editor asks for its text
//! (`hexicon/source`).
//!
//! On Windows, VS Code writes a drive's letter small and its colon
//! escaped (`file:///f%3A/games/start.hxn`), and the build may name the
//! same file `F:\games\start.hxn`; [`key`] makes the two the same.

use hexicon_compiler::builtin::ROOT;

/// The scheme of the built-in files' URIs.
pub(crate) const BUILT_IN: &str = "hexicon:";

/// The path a URI stands for: a path on disk for a `file:` URI, and a
/// built-in file's path for a `hexicon:` one; none for anything else.
pub(crate) fn path_of(uri: &str) -> Option<String> {
    if let Some(rest) = uri.strip_prefix(BUILT_IN) {
        let rest = decode(rest)?;
        let rest = rest.trim_start_matches('/');
        return Some(format!("{ROOT}/{rest}"));
    }
    let rest = uri.strip_prefix("file://")?;
    // A host comes before the path: none (`file:///...`), or
    // `localhost`; a share elsewhere is a Windows UNC path.
    let (host, path) = match rest.find('/') {
        Some(at) => (&rest[..at], &rest[at..]),
        None => (rest, "/"),
    };
    let path = decode(path)?;
    if cfg!(windows) {
        let bytes = path.as_bytes();
        // `/c:/...` is `c:\...`.
        let path = if bytes.len() >= 3
            && bytes[0] == b'/'
            && bytes[1].is_ascii_alphabetic()
            && bytes[2] == b':'
        {
            path[1..].to_owned()
        } else {
            path
        };
        let path = path.replace('/', "\\");
        if host.is_empty() || host.eq_ignore_ascii_case("localhost") {
            Some(path)
        } else {
            Some(format!("\\\\{host}{path}"))
        }
    } else if host.is_empty() || host == "localhost" {
        Some(path)
    } else {
        None
    }
}

/// The URI of a path, as VS Code writes one: built-in files as
/// `hexicon:` ones, and on Windows the drive's letter small and its
/// colon escaped.
pub(crate) fn uri_of(path: &str) -> String {
    let path = path.replace('\\', "/");
    if let Some(rest) = path.strip_prefix(&format!("{ROOT}/")) {
        return format!("{BUILT_IN}/{}", encode(rest));
    }
    let bytes = path.as_bytes();
    if bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':' {
        let drive = (bytes[0] as char).to_ascii_lowercase();
        return format!("file:///{drive}%3A{}", encode(&path[2..]));
    }
    if let Some(share) = path.strip_prefix("//") {
        let (host, rest) = share.split_once('/').unwrap_or((share, ""));
        return format!("file://{host}/{}", encode(rest));
    }
    if path.starts_with('/') {
        format!("file://{}", encode(&path))
    } else {
        format!("file:///{}", encode(&path))
    }
}

/// A path as files are told apart: with `/` between its parts, and on
/// Windows, whose file names do not care about case, all small.
pub(crate) fn key(path: &str) -> String {
    let path = path.replace('\\', "/");
    if cfg!(windows) {
        path.to_lowercase()
    } else {
        path
    }
}

/// A path's text with what a URI cannot have in it escaped: all but
/// letters, digits, `-._~`, and `/`.
fn encode(text: &str) -> String {
    let mut out = String::new();
    for byte in text.bytes() {
        if byte.is_ascii_alphanumeric() || b"-._~/".contains(&byte) {
            out.push(byte as char);
        } else {
            out.push_str(&format!("%{byte:02X}"));
        }
    }
    out
}

/// A URI's text with its escapes undone; none if they make no text.
fn decode(text: &str) -> Option<String> {
    let mut bytes = Vec::new();
    let mut rest = text.as_bytes();
    while let Some((&first, tail)) = rest.split_first() {
        if first == b'%' && tail.len() >= 2 {
            let hex = std::str::from_utf8(&tail[..2]).ok()?;
            bytes.push(u8::from_str_radix(hex, 16).ok()?);
            rest = &tail[2..];
        } else {
            bytes.push(first);
            rest = tail;
        }
    }
    String::from_utf8(bytes).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_built_in_file_is_a_hexicon_uri() {
        assert_eq!(
            uri_of("<hexicon>/hexad/thing.hxn"),
            "hexicon:/hexad/thing.hxn"
        );
        assert_eq!(
            path_of("hexicon:/hexad/thing.hxn").as_deref(),
            Some("<hexicon>/hexad/thing.hxn")
        );
        assert_eq!(
            path_of("hexicon:/hexad/extensions/scenarios.hxn").as_deref(),
            Some("<hexicon>/hexad/extensions/scenarios.hxn")
        );
    }

    #[test]
    fn a_name_with_spaces_and_others_is_escaped_and_read_back() {
        let path = if cfg!(windows) {
            "F:\\My Games\\The #1 Café\\start.hxn"
        } else {
            "/home/me/My Games/The #1 Café/start.hxn"
        };
        let uri = uri_of(path);
        assert!(!uri.contains(' ') && !uri.contains('#'), "{uri}");
        assert_eq!(key(&path_of(&uri).unwrap()), key(path));
    }

    #[cfg(windows)]
    #[test]
    fn a_windows_path_is_written_as_vs_code_writes_it() {
        assert_eq!(
            uri_of("F:\\Apostle\\games\\start.hxn"),
            "file:///f%3A/Apostle/games/start.hxn"
        );
        let path = path_of("file:///f%3A/Apostle/games/start.hxn").unwrap();
        assert_eq!(path, "f:\\Apostle\\games\\start.hxn");
        assert_eq!(key(&path), key("F:/Apostle/games/start.hxn"));
        // Written the other way, with its colon as it is.
        let path = path_of("file:///F:/Apostle/games/start.hxn").unwrap();
        assert_eq!(key(&path), key("f:\\apostle\\games\\START.hxn"));
        assert_eq!(
            path_of("file://server/share/start.hxn").as_deref(),
            Some("\\\\server\\share\\start.hxn")
        );
    }

    #[cfg(not(windows))]
    #[test]
    fn a_path_is_a_file_uri() {
        assert_eq!(uri_of("/home/me/start.hxn"), "file:///home/me/start.hxn");
        assert_eq!(
            path_of("file:///home/me/start.hxn").as_deref(),
            Some("/home/me/start.hxn")
        );
    }

    #[test]
    fn anything_else_is_no_path() {
        assert_eq!(path_of("untitled:Untitled-1"), None);
        assert_eq!(path_of("file:///bad%ZZ"), None);
    }
}
