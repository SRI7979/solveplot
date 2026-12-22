/** Actual Desmos calculator captures. Recreate with scripts/capture-guide-calculators.mjs. */
export type GuideCalculatorImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

function capture(id: string, alt: string, caption: string, width = 1120, height = 720): GuideCalculatorImage {
  return { src: `/images/guides/desmos/${id}.webp`, width, height, alt, caption };
}

export const GUIDE_CALCULATOR_IMAGES = {
  "linear-worked": capture("linear-worked", "Desmos graph of 3x + 4 = 19, a vertical line at x = 5.", "The original equation graphs as a vertical line at x = 5."),
  "linear-practice": capture("linear-practice", "Desmos graph of 4x − 7 = 17, a vertical line at x = 6.", "The x-coordinate is 6 at every point on this vertical line."),
  "direct-regression": capture("direct-regression", "Desmos fits 5(t + 3) − 7(t + 3) ~ 38 and displays t = −22.", "Replacing the equals sign with a tilde lets Desmos fit t = −22.", 720, 280),
  "systems-worked": capture("systems-worked", "Desmos graphs x + y = 12 and 2x − y = 3, crossing at (5, 7).", "Both equations meet at (5, 7)."),
  "systems-practice": capture("systems-practice", "Desmos graphs x + y = 9 and x − y = 1, crossing at (5, 4).", "The shared point is (5, 4)."),
  "systems-parallel": capture("systems-parallel", "Desmos graphs the distinct parallel lines y = 2x + 1 and y = 2x + 4.", "These lines have the same slope and different intercepts, so they never meet."),
  "systems-coincident": capture("systems-coincident", "Desmos graphs x + y = 6 and 2x + 2y = 12 on the same line.", "The two graphs overlap. The second equation is twice the first."),
  "systems-nonlinear": capture("systems-nonlinear", "Desmos graphs y = x squared and y = 4 with crossings at x = −2 and x = 2.", "A line and a curve can have more than one intersection."),
  "regression-worked": capture("regression-worked", "A real Desmos table with (0, 3), (1, 6), and (2, 11), quadratic regression, and f(4) = 27.", "The fit gives a = 1, b = 2, c = 3; evaluating f(4) gives 27."),
  "regression-practice": capture("regression-practice", "Desmos fits the lists x₁ = [0, 1, 2] and y₁ = [2, 5, 10], then evaluates g(3) = 17.", "The fitted quadratic gives g(3) = 17."),
  "regression-linear": capture("regression-linear", "A real Desmos table with (0, 4), (2, 10), and (4, 16), fitted by y₁ ~ mx₁ + b with m = 3 and b = 4.", "Read the rate m = 3 directly below the regression row."),
  "quadratic-worked": capture("quadratic-worked", "Desmos graph of f(x) = x squared − 8x + 12, with its lowest point at (4, −4).", "The vertex’s y-coordinate, −4, is the minimum output."),
  "quadratic-practice": capture("quadratic-practice", "Desmos graphs x squared − 8x + 12 = 0 as two vertical lines at x = 2 and x = 6.", "Both x = 2 and x = 6 satisfy the equation."),
  "quadratic-intersections": capture("quadratic-intersections", "Desmos graphs f(x) = x squared − 8x + 12 and y = 5, intersecting at (1, 5) and (7, 5).", "The output is 5 at inputs 1 and 7."),
} as const;

export type GuideCalculatorImageId = keyof typeof GUIDE_CALCULATOR_IMAGES;

export const GUIDE_CALCULATOR_IMAGE_GROUPS: Record<string, {
  worked: GuideCalculatorImageId;
  practice: GuideCalculatorImageId;
  sections: Record<string, GuideCalculatorImageId[]>;
}> = {
  "desmos-sat": { worked: "linear-worked", practice: "linear-practice", sections: { "sat-workflow": ["direct-regression"] } },
  "systems-of-equations": { worked: "systems-worked", practice: "systems-practice", sections: { "solution-count": ["systems-parallel", "systems-coincident", "systems-nonlinear"] } },
  regression: { worked: "regression-worked", practice: "regression-practice", sections: { "model-choice": ["regression-linear"] } },
  quadratics: { worked: "quadratic-worked", practice: "quadratic-practice", sections: { "quadratic-features": ["quadratic-intersections"] } },
};

/** Graph-only captures for guide cards; the article images retain the calculator entries. */
export const GUIDE_CALCULATOR_THUMBNAILS: Record<string, GuideCalculatorImage> = {
  "desmos-sat": capture("thumb-desmos-sat", "Blue and purple Desmos graphs y = 3x + 4 and y = 19 meet at (5, 19).", "Graphing both sides of 3x + 4 = 19 gives x = 5.", 960, 600),
  "systems-of-equations": capture("thumb-systems-of-equations", "Green and orange Desmos lines x + y = 12 and 2x − y = 3 intersect at (5, 7).", "The shared point is (5, 7).", 960, 600),
  regression: capture("thumb-regression", "An orange quadratic regression curve passes through the blue data points (0, 3), (1, 6), and (2, 11) in Desmos.", "The data fits f(x) = x² + 2x + 3.", 960, 600),
  quadratics: capture("thumb-quadratics", "A purple Desmos parabola f(x) = x² − 8x + 12 crosses the horizontal axis at (2, 0) and (6, 0).", "The roots are x = 2 and x = 6.", 960, 600),
};
