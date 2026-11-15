# IBM Plex Sans

The portfolio serves IBM Plex Sans locally in three normal weights:

- `IBMPlexSans-Regular.woff2`: 400, body text.
- `IBMPlexSans-Medium.woff2`: 500, introductions and project summaries.
- `IBMPlexSans-SemiBold.woff2`: 600, headings, project titles, tags, and controls.

The unmodified WOFF2 files come from the [official IBM Plex repository](https://github.com/IBM/plex/tree/master/packages/plex-sans/fonts/complete/woff2). They are distributed under the SIL Open Font License 1.1; the original copyright notice and license are included in `LICENSE.txt`.

Font declarations live in [`../site.css`](../site.css). The regular face is preloaded in the HTML template, and all faces use `font-display: swap` with system sans-serif fallbacks.
