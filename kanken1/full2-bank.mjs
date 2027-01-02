import {sections} from './build.mjs';
import {literacy} from './full2-literacy.mjs';
import {formats} from './full2-formats.mjs';

const all = [...literacy,...formats];

export const questions = sections.flatMap(section=>all.filter(question=>question.sectionId===section.id));
