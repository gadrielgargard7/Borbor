# Sources checked for this audit

The following upstream documentation and project pages were checked on 26 November 2026. They are included so maintainers can re-check compatibility, limits, and scientific conventions before future releases.

## Rust and bioinformatics

- Rust-bio crate documentation, algorithms and file readers: <https://docs.rs/bio/latest/bio/>
- rust-htslib HTSlib bindings and native build requirements: <https://docs.rs/crate/rust-htslib/latest>
- Noodles format support: <https://docs.rs/noodles/latest/noodles/>
- Needletail FASTA/FASTQ parser: <https://docs.rs/needletail/latest/needletail/>
- pdbtbx parser documentation: <https://docs.rs/pdbtbx/latest/pdbtbx/>
- pdbtbx repository and current project notes: <https://github.com/douweschulte/pdbtbx>
- Rust WebAssembly target constraints: <https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html>
- wasm-bindgen-rayon setup and caveats: <https://docs.rs/wasm-bindgen-rayon/latest/wasm_bindgen_rayon/>

## Browser APIs and visualization

- Mol* package and licence: <https://www.npmjs.com/package/molstar>
- Mol* custom plugin documentation: <https://molstar.org/docs/v5/plugin/custom-library/>
- MDN DecompressionStream: <https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream/DecompressionStream>
- MDN Compression Streams API: <https://developer.mozilla.org/en-US/docs/Web/API/Compression_Streams_API>
- MDN SharedArrayBuffer and cross-origin isolation: <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer>
- Vite Wasm support: <https://vite.dev/guide/features#webassembly>

## Hosting

- Cloudflare Pages limits: <https://developers.cloudflare.com/pages/platform/limits/>
- Cloudflare Pages custom headers: <https://developers.cloudflare.com/pages/configuration/headers/>
- Cloudflare Pages static asset / Functions pricing: <https://developers.cloudflare.com/pages/functions/pricing/>
- Cloudflare Pages custom domains and subdomains: <https://developers.cloudflare.com/pages/configuration/custom-domains/>

## Structural biology

- wwPDB processing procedures: <https://www.wwpdb.org/documentation/procedure>
- PDBx/mmCIF dictionary and format information: <https://mmcif.wwpdb.org/>

## Notes

Crate and npm versions, browser feature support, and service plan limits are moving targets. Pin the version actually tested by CI, retain lockfiles, and rerun the compatibility spikes when upgrading major versions. The existence of a format reader does not prove its suitability for browser streaming, complete metadata extraction, or a given Wasm target.
