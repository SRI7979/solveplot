/** Public reading and existing practice destinations; no protected question content. */
export const STUDY_LINKS = [
  { guide: "desmos-sat", title: "How to use Desmos for SAT Math", lessons: ["introduction-to-desmos", "graphing-equations"], skills: ["linear-one"], practiceLabel: "Linear equation practice" },
  { guide: "systems-of-equations", title: "Systems of equations in Desmos", lessons: ["systems-of-equations", "intersections-and-intercepts"], skills: ["linear-systems"], practiceLabel: "Systems of equations practice" },
  { guide: "regression", title: "Desmos regression: tables and models", lessons: ["regression", "tables", "statistics-and-data-analysis"], skills: ["two-variable-data"], practiceLabel: "Data and model practice" },
  { guide: "quadratics", title: "Quadratic roots and vertices in Desmos", lessons: ["quadratics", "functions-and-transformations"], skills: ["nonlinear-functions", "nonlinear-equations"], practiceLabel: "Nonlinear function practice" },
] as const;

export function guidesForLesson(slug: string) {
  return STUDY_LINKS.filter(item => item.lessons.some(lesson => lesson === slug));
}

export function guidesForSkills(skills: readonly string[]) {
  return STUDY_LINKS.filter(item => item.skills.some(skill => skills.includes(skill)));
}
