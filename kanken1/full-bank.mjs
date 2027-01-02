import {sections} from './build.mjs';
import {literacy} from './full-literacy.mjs';
import {formats} from './full-formats.mjs';

const all = [...literacy,...formats];

export const questions = sections.flatMap(section=>all.filter(question=>question.sectionId===section.id));
