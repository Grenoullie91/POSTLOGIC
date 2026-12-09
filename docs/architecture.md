# Architecture

The browser reads server-rendered pages, feeds and public JSON. Interactive modules handle the theme, topic map and browser-local reading state. The Node.js server routes requests and assembles views from a catalogue shared with retrieval. SQLite stores discussions, contact-bearing submissions and editorial state through separate access paths.

| Component | Responsibility |
| --- | --- |
| [HTTP runtime](../server.mjs) | Routing, response headers, access checks and origin validation |
| [Catalogue](../content/catalog.mjs) | Topic identities, sources and map edges |
| [Contribution intake](../lib/contributions.mjs) | Private submissions, status and editorial history |
| [Radar store](../lib/radar/store.mjs) | Repository observations, analysis and publication versions |
| [Journal approval](../lib/journal/approval.mjs) | Exact revision records and approval checks |
| [Retrieval](../lib/retrieval.mjs) | Source selection from eligible editorial text |
| [Browser modules](../public/client.js) | Interaction and accessibility over regular navigation |

An editorial submission can become a private working copy after acceptance. Acceptance by itself does not make the submission public. Production reviews can approve a content hash and release an exact revision. Publishing and checking are distinct operations. The public export excludes production data, deployment definitions and credential material.
