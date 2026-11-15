# IBM Plex Sans

The portfolio serves IBM Plex Sans locally in four normal weights:

- `IBMPlexSans-Regular.woff2`: 400, retained as the regular face.
- `IBMPlexSans-Medium.woff2`: 500, body text, introductions, and project summaries.
- `IBMPlexSans-SemiBold.woff2`: 600, labels, navigation, tags, and controls.
- `IBMPlexSans-Bold.woff2`: 700, headings, project titles, and metrics.

The unmodified WOFF2 files come from the [official IBM Plex repository](https://github.com/IBM/plex/tree/master/packages/plex-sans/fonts/complete/woff2). They are distributed under the SIL Open Font License 1.1; the original copyright notice and license are included in `LICENSE.txt`.

Font declarations and the shared type scale live in [`../site.css`](../site.css). The medium face is preloaded in `index.html`, and all faces use `font-display: swap` with system sans-serif fallbacks.
