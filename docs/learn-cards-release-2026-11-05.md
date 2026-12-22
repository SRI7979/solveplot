# Learn cards and local updates release

Released November 5, 2026 at the user’s request. Production deployment `dpl_P7AWqvsUYogBrccLPe1e5FcRujpb` serves https://solveplot.com from `/private/tmp/solveplot-cards-release-20261105`. Previous deployment: `dpl_6p4ewxxuGMTbq21p6SPCUUwkt2jP`.

The Learn catalog again uses individual illustrated cards, grouped by level, with visible progress statistics and resume links. Only the catalog component and its CSS were restored to the earlier layout; lesson content, progress storage, and lesson readers were preserved. The other current local source changes, including the v21 root-workflow and explanation updates, solution loading placeholders, and unframed homepage logo, were also shipped. GPT-6.1 Terra Low production configuration was retained.

The question-bank prototype remains local. Its route and five navigation/loading integration files were excluded or stripped only in the isolated release copy. Comparing the release with the working source confirmed that these were the only source exclusions. The production question-bank URL returns 404 and no question-bank links appear in the checked pages. No local prototype files were removed.

Validation: 739 application tests, three budget tests, build, lint, typecheck, release-note check, client-secret checks, and evaluation-schema validation passed. Both local and production search audits passed for 46 routes, two resources, and 21 crawler user-agent probes. Desktop and mobile browser checks verified both 12-lesson paths, individual cards, search, and the signed-out lesson sign-in gate; production checks confirmed the homepage, Learn, solver entrance, and dated update page load without browser errors. No paid AI solve was run, so this deployment is not a new model-quality benchmark.

Release manifests and HTTP evidence are retained under `.solveplot-debug/releases/2026-11-05/`. The production release note is `/updates/lesson-cards-and-clearer-methods-2026-11-05`. Localhost:3000 continues to serve the working app, including the unshipped question-bank prototype.
