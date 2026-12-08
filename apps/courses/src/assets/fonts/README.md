# Fonts

Self-hosted so visitors' browsers never contact Google Fonts. The `@font-face` rules are inline in `apps/courses/src/index.html` (it is served with `no-cache`, so changes there take effect at once).

| Family | Weights | Files | License |
|---|---|---|---|
| Fira Code | 400 | `fira-code-latin(-ext).woff2` | SIL OFL 1.1, `OFL-FiraCode.txt` |
| Roboto | 400, 700 (one variable file) | `roboto-latin(-ext).woff2` | SIL OFL 1.1, `OFL-Roboto.txt` |
| Rubik | 500 | `rubik-latin(-ext).woff2` | SIL OFL 1.1, `OFL-Rubik.txt` |

Source: the files Google Fonts served for `css2?family=Fira+Code&family=Roboto:wght@400;700&family=Rubik:wght@500` on 2026-12-08, Latin and Latin Extended subsets only (the courses are in English). License texts from `github.com/google/fonts/ofl/*/OFL.txt`. A second fetch from fonts.gstatic.com the same day returned byte-identical files:

```
e085302eadab753affd241cc3798c2fcc0545e5832f2bdd1bd4d24d3b845fb2d  fira-code-latin-ext.woff2
5c18638f71017f85e57ee3ae86cdb2ed1f7f0fb57ac0ebea115354f429ba99a6  fira-code-latin.woff2
cdd53dc5576a79f35cf280dfbd9c1cb2a5dd2f0ede30afba9b9ccdc7fe12e7d0  roboto-latin-ext.woff2
0a44e0bb6ba5c8537e8814c148ef7755f1bce12112361231f595ecc584a18d7a  roboto-latin.woff2
183b403814bbaaa47472c9afc87739542ff08cc6c433101efefebb7c8cfe94ac  rubik-latin-ext.woff2
4dc2b8b02ad74d0a5d258b780ff029a7ecac58102034ae4a40694c01b5570946  rubik-latin.woff2
```

If you add a font or a weight, add its files here and its rules to `index.html`. Don't link to fonts.googleapis.com.
