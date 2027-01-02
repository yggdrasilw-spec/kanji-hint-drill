import {sections} from './build.mjs';
import {literacy} from './full3-literacy.mjs';
import {formats} from './full3-formats.mjs';

const all = [...literacy,...formats];

export const questions = sections.flatMap(section=>all.filter(question=>question.sectionId===section.id));
