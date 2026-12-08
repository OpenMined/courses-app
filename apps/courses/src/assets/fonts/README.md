# Fonts

Self-hosted so visitors' browsers never contact Google Fonts. The `@font-face` rules are inline in `apps/courses/src/index.html` (it is served with `no-cache`, so changes there take effect at once).

| Family | Weights | Files | License |
|---|---|---|---|
| Fira Code | 400 | `fira-code-latin(-ext).woff2` | SIL OFL 1.1, `OFL-FiraCode.txt` |
| Roboto | 400, 700 (one variable file) | `roboto-latin(-ext).woff2` | SIL OFL 1.1, `OFL-Roboto.txt` |
| Rubik | 500 | `rubik-latin(-ext).woff2` | SIL OFL 1.1, `OFL-Rubik.txt` |

Source: the files Google Fonts served for `css2?family=Fira+Code&family=Roboto:wght@400;700&family=Rubik:wght@500` on 2026-12-08, Latin and Latin Extended subsets only (the courses are in English). License texts from `github.com/google/fonts/ofl/*/OFL.txt`.

If you add a font or a weight, add its files here and its rules to `index.html`. Don't link to fonts.googleapis.com.
