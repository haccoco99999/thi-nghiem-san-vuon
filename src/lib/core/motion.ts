/** whether the student asked for less motion (prefers-reduced-motion): ambient motion stops, camera moves fade */
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
