# Web site

The website that presents the Mac game ports: a React app, built into plain files for GitHub Pages at
`https://sanyokkua.github.io/porting-kit/`. It is built and published by `.github/workflows/web-site.yml`; publishing is
closed until the repository variable `WEB_SITE_DEPLOY` is `true`.

Node 26 is needed. Run the commands in this folder.

```sh
npm ci              # once
npm run dev         # http://localhost:5173/porting-kit/
npm run check       # Prettier, ESLint, TypeScript
npm test            # unit tests
npm run build       # check, then the site in dist/
npx playwright install   # once, the test browsers
npm run e2e         # browser tests of dist/, so build first
npm run releases    # optional: ask GitHub for the newest installers
```

After releasing a game, start the workflow (GitHub, Actions, "web-site", "Run workflow" on `main`), otherwise the site keeps
offering the previous version. While the site is not public, there is nothing to start.

The first start prepares the pictures, which takes a while; later runs only do the changed ones.

## Speed

Lighthouse, phone setting, median of three runs on 2026-12-26 with commit `9d05302`, served locally with gzip:

| Page    | Performance | Accessibility | Best practices | SEO | Largest picture or text shown after |
| ------- | ----------- | ------------- | -------------- | --- | ----------------------------------- |
| Home    | 99          | 100           | 100            | 100 | 2.1 s                               |
| FlatOut | 97          | 100           | 100            | 100 | 2.6 s                               |
| Install | 100         | 100           | 100            | 100 | 0.8 s                               |

The limits are 90 for performance and 100 for the rest.

## More

- How it works, and how to add a game, change a text or publish a new release: [docs/web-site.md](../docs/web-site.md)
- Pictures and their rules: [screenshots/README.md](screenshots/README.md)
