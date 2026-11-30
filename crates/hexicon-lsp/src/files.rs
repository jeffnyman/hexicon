//! The files a compile reads: the editor's text of those it has open,
//! saved or not, and the disk's of the rest. Nothing is written.

use std::collections::HashMap;

use hexicon_compiler::pp::SourceFiles;

use crate::uri::key;

/// The files on disk, with the editor's text in place of those it has
/// open, by their [`key`]s.
pub(crate) struct Overlay {
    pub(crate) open: HashMap<String, String>,
}

impl SourceFiles for Overlay {
    fn read(&mut self, name: &str) -> Option<Vec<u8>> {
        match self.open.get(&key(name)) {
            Some(text) => Some(text.clone().into_bytes()),
            None => std::fs::read(name).ok(),
        }
    }

    fn exists(&mut self, name: &str) -> bool {
        self.open.contains_key(&key(name)) || std::path::Path::new(name).is_file()
    }

    // The character sets are the ones programs have, from the VM.
    fn decode(&mut self, charset: &str, bytes: &[u8]) -> Option<Vec<u8>> {
        hexicon_vm::decode_text(charset, bytes).map(String::into_bytes)
    }
}

/// A file's text: the editor's, a built-in one's, or the disk's.
pub(crate) fn text_of(open: &HashMap<String, String>, path: &str) -> Option<String> {
    if let Some(text) = open.get(&key(path)) {
        return Some(text.clone());
    }
    let bytes = match hexicon_compiler::builtin::file(path) {
        Some(bytes) => bytes.to_vec(),
        None => std::fs::read(path).ok()?,
    };
    Some(String::from_utf8_lossy(&bytes).into_owned())
}
