// The comparison glyphs are elementary characters with the same classical radical.
// Distractors retain a comparable placement when possible.
const forms = [
  [149,'言','ごんべん','左','話読記評誤討','語詩認','晴線粉持材住'],
  [75,'木','きへん','左','根植標株模','林板材','語線粉持晴住'],
  [120,'糸','いとへん','左','統編純縮','紙線絵','林語持晴粉住'],
  [162,'辶','しんにょう','左下','週過退','道近送','起庭建処'],
  [173,'雨','あめかんむり','上','電','雪雲','空穴草花管'],
  [61,'心','こころ','下','急忠忘','思息感','照受皿声姿'],
  [38,'女','おんなへん','左','婦','姉妹','晴語持林住'],
  [72,'日','ひへん','左','暗暖','晴明','語線粉持材住'],
  [184,'食','しょくへん','左','飼','飲飯','銀詩粉枝持'],
  [118,'竹','たけかんむり','上','答筋策','筆箱管','花草雪家空'],
  [119,'米','こめへん','左','精','粉','紙情晴持清'],
  [112,'石','いしへん','左','磁','研破','語銀粉持晴'],
  [85,'氵','さんずい','左','洗潮','海池河','情晴持語住'],
  [64,'扌','てへん','左','探操','投打持','清線林晴語住'],
  [9,'亻','にんべん','左','値優','住体休','海林紙語晴持'],
  [40,'宀','うかんむり','上','宇宝','家安室','空穴草花管'],
  [170,'阝','こざとへん','左','降障','院陸限','都部住海持'],
  [167,'金','かねへん','左','針鋼','銀鉄銅','研粉持語晴'],
  [18,'刂','りっとう','右','割劇','列利判','放改故配都'],
];

export const grade5RadicalReview = forms.flatMap(([radicalNumber,shape,name,position,targets,matches,other])=>
  [...targets].map((target,index)=>{
    const answer = matches[index % matches.length];
    const choices = [answer,...[...other].map((_,part)=>other[(index+part)%other.length]).slice(0,3)];
    return {
      id:'k5-radical-membership-'+target.codePointAt(0).toString(16),
      gradeId:'5',sectionId:'radical-pair',practiceOnly:true,subtype:'radical-membership',
      type:'choice-generic',word:target,targetChar:target,answer,choices,radicalNumber,
      groupInstruction:'表示された漢字と同じ部首を持つ漢字を一つ選びましょう。',
      explanation:'「'+target+'」と「'+answer+'」は、'+position+'の「'+shape+'」（'+name+'）が部首です。',
    };
  }));
