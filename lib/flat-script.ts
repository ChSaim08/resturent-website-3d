/** Screens too short for the 3D scenes and their words: phones held sideways, or very large text. */
export const SHORT = "(max-height: 479px)";

/** Runs before the first paint, so the page never shows one layout and jumps to the other. */
export const FLAT_SCRIPT = `if(matchMedia("${SHORT}").matches||navigator.connection&&navigator.connection.saveData)document.documentElement.setAttribute("data-flat","")`;
