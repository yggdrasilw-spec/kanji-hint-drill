import {buildQuestions, readRow, rows} from './question-builders.mjs';

export const jukujikun=`
土筆|つくし|春の土手に□が顔を出した。
海星|ひとで|潮だまりの底に、腕を広げた□がいた。
百舌|もず|□が枝にとまり、短い声で鳴いた。
木通|あけび|山道で紫に色づいた□の実を見つけた。
土産|みやげ|島で作った菓子を旅の□に選んだ。
時雨|しぐれ|晴れ間が見えたかと思うと、□が落ちてきた。
麦酒|びーる|旅の宿で、大麦を原料とする冷えた□を注文した。|「ばくしゅ」とも読む。|ばくしゅ
硝子|がらす|庭に面した□戸を開けて、風を入れた。|材料を指す日常語。音読みでは「しょうし」とも読む。|しょうし
`;

export const jukujikunSupplement=buildQuestions([['jukujikun',rows(jukujikun).map(readRow)]],'practice');
