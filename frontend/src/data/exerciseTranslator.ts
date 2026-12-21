import {
  ANATOMY_MUSCLE_LABELS,
  FineMuscleId,
  MuscleId,
  expandLegacyMuscleIds,
  getEquipmentLabel
} from '../types/workout';

/**
 * 1) 高频经典动作精确中文词典（优先命中，保证译名地道准确）
 */
const EXACT_NAME_ZH: Record<string, string> = {
  // —— 胸部 ——
  'barbell bench press': '杠铃平板卧推',
  'barbell incline bench press': '上斜杠铃卧推',
  'barbell decline bench press': '下斜杠铃卧推',
  'barbell close-grip bench press': '窄距杠铃卧推',
  'barbell wide-grip bench press': '宽距杠铃卧推',
  'barbell guillotine bench press': '断头台杠铃卧推',
  'barbell floor press': '杠铃地板卧推',
  'dumbbell bench press': '哑铃平板卧推',
  'dumbbell incline bench press': '上斜哑铃卧推',
  'dumbbell decline bench press': '下斜哑铃卧推',
  'dumbbell fly': '哑铃平板飞鸟',
  'dumbbell incline fly': '上斜哑铃飞鸟',
  'dumbbell decline fly': '下斜哑铃飞鸟',
  'dumbbell pullover': '哑铃仰卧拉举',
  'dumbbell squeeze press': '哑铃挤压卧推',
  'dumbbell floor press': '哑铃地板卧推',
  'cable crossover': '龙门架绳索夹胸',
  'cable standing fly': '站姿绳索夹胸',
  'cable chest fly': '绳索夹胸',
  'cable incline fly': '上斜绳索夹胸',
  'cable decline fly': '下斜绳索夹胸',
  'cable low fly': '低位绳索夹胸（上胸）',
  'cable middle fly': '中位绳索夹胸',
  'cable high fly': '高位绳索夹胸（下胸）',
  'cable chest press': '绳索推胸',
  'lever chest press': '器械坐姿推胸',
  'lever incline chest press': '器械上斜推胸',
  'lever decline chest press': '器械下斜推胸',
  'lever seated fly': '蝴蝶机夹胸',
  'lever pec deck fly': '蝴蝶机夹胸',
  'smith bench press': '史密斯机平板卧推',
  'smith incline bench press': '史密斯机上斜卧推',
  'smith decline bench press': '史密斯机下斜卧推',
  'push-up': '俯卧撑',
  'push up': '俯卧撑',
  'diamond push-up': '钻石俯卧撑',
  'incline push-up': '上斜俯卧撑',
  'decline push-up': '下斜俯卧撑',
  'wide grip push-up': '宽距俯卧撑',
  'archer push up': '弓箭手俯卧撑',
  'chest dip': '双杠臂屈伸（偏胸）',
  'weighted chest dip': '负重双杠臂屈伸（偏胸）',
  'assisted chest dip': '辅助双杠臂屈伸（偏胸）',

  // —— 背部 ——
  'pull-up': '引体向上',
  'pull up': '引体向上',
  'chin-up': '反手引体向上',
  'chin up': '反手引体向上',
  'archer pull up': '弓箭手引体向上',
  'assisted pull-up': '辅助引体向上',
  'assisted standing pull-up': '站姿辅助引体向上',
  'assisted standing chin-up': '站姿辅助反手引体向上',
  'assisted parallel close grip pull-up': '辅助对握窄距引体向上',
  'assisted parallel close grip chin-up': '辅助对握窄距反手引体向上',
  'assisted close grip pull-up': '辅助窄距引体向上',
  'assisted wide grip pull-up': '辅助宽距引体向上',
  'weighted pull-up': '负重引体向上',
  'wide grip pull-up': '宽距引体向上',
  'alternate lateral pulldown': '交替高位下拉',
  'cable pulldown': '高位下拉',
  'cable lat pulldown': '高位下拉',
  'cable wide grip lat pulldown': '宽距高位下拉',
  'cable close grip pulldown': '窄距高位下拉',
  'cable neutral grip pulldown': '对握高位下拉',
  'cable one arm pulldown': '单臂高位下拉',
  'cable straight arm pulldown': '直臂下压',
  'cable seated row': '坐姿绳索划船',
  'seated cable row': '坐姿绳索划船',
  'cable seated wide-grip row': '宽距坐姿绳索划船',
  'cable one arm seated row': '单臂坐姿绳索划船',
  'barbell bent over row': '俯身杠铃划船',
  'barbell reverse grip bent over row': '反手俯身杠铃划船',
  'barbell pendlay row': '彭德雷杠铃划船',
  'barbell t-bar row': 'T杆划船',
  'barbell shrug': '杠铃耸肩',
  'dumbbell shrug': '哑铃耸肩',
  'cable shrug': '绳索耸肩',
  'smith shrug': '史密斯机耸肩',
  'trap bar shrug': '六角杠耸肩',
  'dumbbell bent over row': '俯身哑铃划船',
  'dumbbell one arm bent-over row': '单臂哑铃划船',
  'dumbbell incline row': '上斜凳胸部支撑划船',
  'chest supported dumbbell row': '上斜凳胸部支撑划船',
  'dumbbell pullover': '哑铃仰卧拉举',
  'inverted row': '反向划船',
  'australian pull up': '澳式引体向上',
  'barbell deadlift': '传统杠铃硬拉',
  'barbell sumo deadlift': '相扑硬拉',
  'barbell rack pull': '架上硬拉',
  'hyperextension': '山羊挺身（背屈伸）',
  'back extension': '背部伸展（山羊挺身）',
  'weighted hyperextension': '负重山羊挺身',
  'lever t-bar row': '器械T杆划船',
  'lever seated row': '器械坐姿划船',
  'lever high row': '器械高位划船',
  'lever pulldown': '器械高位下拉',

  // —— 肩部 ——
  'barbell standing overhead press': '站姿杠铃推举',
  'barbell seated overhead press': '坐姿杠铃推举',
  'barbell overhead press': '杠铃推举',
  'barbell military press': '杠铃实力推',
  'barbell front raise': '杠铃前平举',
  'barbell upright row': '杠铃直立划船',
  'dumbbell shoulder press': '哑铃肩推',
  'dumbbell seated shoulder press': '坐姿哑铃肩推',
  'dumbbell standing shoulder press': '站姿哑铃肩推',
  'dumbbell arnold press': '阿诺德哑铃推举',
  'dumbbell lateral raise': '哑铃侧平举',
  'dumbbell seated lateral raise': '坐姿哑铃侧平举',
  'dumbbell one arm lateral raise': '单臂哑铃侧平举',
  'dumbbell front raise': '哑铃前平举',
  'dumbbell rear lateral raise': '俯身哑铃后束飞鸟',
  'dumbbell bent over rear delt raise': '俯身哑铃后束飞鸟',
  'dumbbell lying rear delt raise': '俯卧哑铃后束飞鸟',
  'cable lateral raise': '绳索侧平举',
  'cable one arm lateral raise': '单臂绳索侧平举',
  'cable front raise': '绳索前平举',
  'cable face pull': '绳索面拉',
  'cable rear delt fly': '绳索后束反向飞鸟',
  'cable rear delt row (with rope)': '绳索面拉（后束划船）',
  'cable upright row': '绳索直立划船',
  'lever lateral raise': '器械侧平举',
  'lever shoulder press': '器械坐姿肩推',
  'lever reverse fly': '蝴蝶机反向飞鸟（后束）',
  'smith seated shoulder press': '史密斯机坐姿肩推',
  'smith standing shoulder press': '史密斯机站姿肩推',
  'smith upright row': '史密斯机直立划船',
  'band face pull': '弹力带面拉',
  'band pull apart': '弹力带面拉展开',
  'pike push up': '折刀俯卧撑',
  'handstand push-up': '倒立撑',

  // —— 腿部 / 臀部 ——
  'barbell full squat': '杠铃全蹲',
  'barbell squat': '杠铃深蹲',
  'barbell back squat': '杠铃颈后深蹲',
  'barbell front squat': '杠铃颈前深蹲',
  'barbell sumo squat': '相扑杠铃深蹲',
  'barbell box squat': '杠铃箱式深蹲',
  'barbell pause squat': '停顿杠铃深蹲',
  'barbell hack squat': '杠铃哈克深蹲',
  'barbell zercher squat': '泽奇深蹲',
  'barbell romanian deadlift': '杠铃罗马尼亚硬拉 (RDL)',
  'barbell stiff-legged deadlift': '杠铃直腿硬拉',
  'barbell hip thrust': '杠铃臀推',
  'barbell glute bridge': '杠铃臀桥',
  'barbell lunge': '杠铃箭步蹲',
  'barbell walking lunge': '杠铃行走箭步蹲',
  'barbell bulgarian split squat': '杠铃保加利亚分腿蹲',
  'barbell good morning': '杠铃早安式体前屈',
  'barbell standing calf raise': '站姿杠铃提踵',
  'dumbbell goblet squat': '高脚杯哑铃深蹲',
  'dumbbell squat': '哑铃深蹲',
  'dumbbell sumo squat': '哑铃相扑深蹲',
  'dumbbell romanian deadlift': '哑铃罗马尼亚硬拉',
  'dumbbell stiff-leg deadlift': '哑铃直腿硬拉',
  'dumbbell lunge': '哑铃箭步蹲',
  'dumbbell walking lunge': '哑铃行走箭步蹲',
  'dumbbell reverse lunge': '哑铃后撤箭步蹲',
  'dumbbell step-up': '哑铃登阶',
  'dumbbell bulgarian split squat': '哑铃保加利亚分腿蹲',
  'dumbbell single leg split squat': '哑铃保加利亚分腿蹲',
  'dumbbell standing calf raise': '站姿哑铃提踵',
  'lever leg extension': '坐姿腿屈伸',
  'leg extension': '坐姿腿屈伸',
  'lever lying leg curl': '俯卧腿弯举',
  'lever seated leg curl': '坐姿腿弯举',
  'lever standing leg curl': '站姿腿弯举',
  'sled 45° leg press': '45度倒蹬腿举',
  'sled leg press': '倒蹬腿举',
  'lever leg press': '器械坐姿腿举',
  'sled hack squat': '哈克深蹲机',
  'lever seated hip abduction': '坐姿髋外展（臀中肌）',
  'lever seated hip adduction': '坐姿髋内收',
  'lever standing calf raise': '器械站姿提踵',
  'lever seated calf raise': '器械坐姿提踵',
  'cable pull through': '绳索胯下后拉（屈髋）',
  'cable hip abduction': '绳索髋外展（臀中肌）',
  'cable hip adduction': '绳索髋内收',
  'cable glute kickback': '绳索后踢腿（臀大肌）',
  'glute bridge': '自重臀桥',
  'single leg glute bridge': '单腿臀桥',
  'hip thrust': '臀推',
  'bodyweight squat': '徒手深蹲',
  'pistol squat': '单腿手枪深蹲',
  'nordic hamstring curl': '北欧挺（腘绳肌离心）',
  'clamshell': '蚌壳式开合（臀中肌）',
  'fire hydrant': '跪姿侧抬腿（臀中肌）',
  'walking lunge': '徒手行走箭步蹲',
  'split squat': '分腿蹲',
  'sissy squat': '西斯深蹲',
  'calf raise': '徒手提踵',

  // —— 手臂 ——
  'barbell curl': '杠铃弯举',
  'barbell reverse curl': '杠铃反握弯举',
  'barbell preacher curl': '杠铃牧师凳弯举',
  'barbell drag curl': '杠铃拖拉弯举',
  'barbell wrist curl': '杠铃坐姿腕弯举',
  'barbell reverse wrist curl': '杠铃反向腕弯举',
  'ez barbell curl': 'EZ曲杆弯举',
  'ez barbell preacher curl': 'EZ曲杆牧师凳弯举',
  'ez barbell close grip curl': 'EZ曲杆窄距弯举',
  'ez barbell lying triceps extension': 'EZ曲杆仰卧臂屈伸（碎颅者）',
  'barbell lying triceps extension': '杠铃仰卧臂屈伸',
  'barbell close grip bench press': '窄距杠铃卧推（偏三头）',
  'dumbbell biceps curl': '哑铃二头弯举',
  'dumbbell alternate biceps curl': '交替哑铃弯举',
  'dumbbell hammer curl': '哑铃锤式弯举（肱肌）',
  'dumbbell alternate hammer curl': '交替哑铃锤式弯举',
  'dumbbell incline curl': '上斜哑铃弯举',
  'dumbbell concentration curl': '哑铃集中弯举',
  'dumbbell preacher curl': '哑铃牧师凳弯举',
  'dumbbell spider curl': '哑铃蜘蛛弯举',
  'dumbbell zottman curl': '佐特曼哑铃弯举',
  'dumbbell triceps extension': '哑铃过顶臂屈伸',
  'dumbbell one arm triceps extension': '单臂哑铃臂屈伸',
  'dumbbell kickback': '哑铃俯身臂屈伸（踢肘）',
  'dumbbell wrist curl': '哑铃腕弯举',
  'cable curl': '绳索弯举',
  'cable hammer curl (with rope)': '绳索锤式弯举（肱肌）',
  'cable one arm curl': '单臂绳索弯举',
  'cable overhead curl': '高位双臂绳索弯举',
  'cable pushdown': '绳索下压',
  'cable triceps pushdown': '绳索三头下压',
  'cable triceps pushdown (v-bar)': 'V把绳索下压',
  'cable rope pushdown': '绳索长绳下压',
  'cable overhead triceps extension': '绳索过顶臂屈伸',
  'cable reverse grip pushdown': '反握绳索下压',
  'cable one arm triceps pushdown': '单臂绳索下压',
  'triceps dip': '双杠臂屈伸（偏三头）',
  'bench dip': '凳上臂屈伸',
  'assisted triceps dip': '辅助双杠臂屈伸',
  'farmer walk': '农夫行走（握力）',
  "farmer's walk": '农夫行走（握力）',

  // —— 核心 / 有氧 / 拉伸 ——
  'hanging leg raise': '悬垂举腿',
  'hanging knee raise': '悬垂屈膝抬腿',
  'hanging straight leg raise': '悬垂直腿举腿',
  'crunch': '卷腹',
  'crunch floor': '地面卷腹',
  'decline crunch': '下斜卷腹',
  'reverse crunch': '反向卷腹（下腹）',
  'cable crunch': '跪姿绳索卷腹',
  'sit-up': '仰卧起坐',
  'sit up': '仰卧起坐',
  'russian twist': '俄罗斯转体',
  'plank': '平板支撑',
  'side plank': '侧平板支撑',
  'dead bug': '死虫式核心控制',
  'bird dog': '鸟狗式核心稳定',
  'ab roller': '健腹轮滚动',
  'wheel rollout': '健腹轮滚动',
  'mountain climber': '登山跑',
  'leg raise': '仰卧举腿（下腹）',
  'lying leg raise': '仰卧举腿（下腹）',
  'flutter kicks': '仰卧剪刀腿',
  'bicycle crunch': '空中自行车卷腹',
  'v-up': '两头起（V字卷腹）',
  'dragon flag': '龙旗',
  'l-sit': 'L字支撑',
  'wood chop': '绳索伐木式转体',
  'cable wood chop': '绳索伐木式转体',
  'pallof press': '帕洛夫抗旋转推举',
  'burpee': '波比跳',
  'jumping jack': '开合跳',
  'high knees': '高抬腿',
  'battle ropes': '战绳',
  'box jump': '跳箱',
  'jump rope': '跳绳'
};

/**
 * 2) 长短语修饰词规则表（按长度降序匹配，先摘取特征再组合中文）
 */
const PHRASE_PATTERNS: Array<[RegExp, string]> = [
  // —— 复合握法 / 姿态 ——
  [/\bbehind(?: the)? neck\b/gi, '颈后'],
  [/\bparallel close grip\b/gi, '对握窄距'],
  [/\bclose[- ]grip\b/gi, '窄距'],
  [/\bnarrow[- ]grip\b/gi, '窄距'],
  [/\bwide[- ]grip\b/gi, '宽距'],
  [/\bneutral[- ]grip\b/gi, '对握'],
  [/\breverse[- ]grip\b/gi, '反手'],
  [/\bunderhand grip\b/gi, '反手'],
  [/\boverhand grip\b/gi, '正手'],
  [/\bmixed grip\b/gi, '混合握'],
  [/\bmedium grip\b/gi, '中距'],
  [/\bopen grip\b/gi, '开握'],
  [/\bunderhand\b/gi, '反手'],
  [/\boverhand\b/gi, '正手'],
  [/\bchest supported\b/gi, '胸部支撑'],
  [/\bbent[- ]over\b/gi, '俯身'],
  [/\bbent knee\b/gi, '屈膝'],
  [/\bstraight[- ]arm\b/gi, '直臂'],
  [/\bstraight[- ]leg\b/gi, '直腿'],
  [/\bstiff[- ]leg(?:ged)?\b/gi, '直腿'],
  [/\bsingle[- ]arm\b|\bone[- ]arm\b|\bunilateral\b/gi, '单臂'],
  [/\bsingle[- ]leg\b|\bone[- ]leg\b/gi, '单腿'],
  [/\balternat(?:e|ing)\b/gi, '交替'],
  [/\bseated\b/gi, '坐姿'],
  [/\bstanding\b/gi, '站姿'],
  [/\bkneeling\b/gi, '跪姿'],
  [/\bhalf[- ]kneeling\b/gi, '半跪姿'],
  [/\blying\b/gi, '仰卧'],
  [/\bprone\b/gi, '俯卧'],
  [/\bsupine\b/gi, '仰卧'],
  [/\bincline\b/gi, '上斜'],
  [/\bdecline\b/gi, '下斜'],
  [/\bflat\b/gi, '平板'],
  [/\bside[- ]lying\b/gi, '侧卧'],
  [/\boverhead\b/gi, '过顶'],
  [/\bhanging\b/gi, '悬垂'],
  [/\bassisted\b/gi, '辅助'],
  [/\bweighted\b/gi, '负重'],
  [/\bexplosive\b/gi, '爆发力'],
  [/\bplyometric\b/gi, '增强式'],
  [/\bisometric\b/gi, '静力'],
  [/\bconcentration\b/gi, '集中'],
  [/\bpreacher\b/gi, '牧师凳'],
  [/\bspider\b/gi, '蜘蛛'],
  [/\bbulgarian\b/gi, '保加利亚'],
  [/\barcher\b/gi, '弓箭手'],
  [/\bcommando\b/gi, '特种兵'],
  [/\bglute[- ]ham\b/gi, '臀腿综合'],
  [/\bwith rope\b|\(with rope\)/gi, '长绳'],
  [/\bwith v-bar\b|\(v-bar\)/gi, 'V把'],
  [/\bon stability ball\b|\bon exercise ball\b/gi, '瑞士球'],
  [/\bon bosu ball\b/gi, '波速球'],
  [/\bon bench\b/gi, '凳上'],
  [/\bon floor\b/gi, '地面'],
  [/\bon mat\b/gi, '垫上'],
  [/\bsmith(?: machine)?\b/gi, '史密斯机'],
  [/\btrap bar\b|\bhex bar\b/gi, '六角杠'],
  [/\bez[- ]barbell\b|\bez[- ]bar\b/gi, 'EZ曲杆'],
  [/\bolympic barbell\b/gi, '奥杆'],
  [/\bbarbell\b/gi, '杠铃'],
  [/\bdumbbell\b/gi, '哑铃'],
  [/\bkettlebell\b/gi, '壶铃'],
  [/\bcable\b/gi, '绳索'],
  [/\bleverage\b|\blever\b/gi, '器械'],
  [/\bsled\b/gi, '踏板机'],
  [/\bmachine\b/gi, '器械'],
  [/\bresistance band\b|\bband\b/gi, '弹力带'],
  [/\bsuspension\b|\btrx\b/gi, '悬挂带'],
  [/\bmedicine ball\b/gi, '药球'],
  [/\bfoam roll(?:er)?\b/gi, '泡沫轴'],
  [/\bstability ball\b|\bexercise ball\b/gi, '瑞士球'],
  [/\bbosu ball\b/gi, '波速球'],
  [/\bbodyweight\b/gi, '徒手'],
  [/\bweighted plate\b|\bplate\b/gi, '杠铃片'],
  [/\b45°|\b45 degree\b/gi, '45度'],
  [/\b30°|\b30 degree\b/gi, '30度'],
  [/\b90°|\b90 degree\b/gi, '90度'],

  // —— 动作核心词干 ——
  [/\bface pull\b/gi, '面拉'],
  [/\bpull[- ]?up\b/gi, '引体向上'],
  [/\bchin[- ]?up\b/gi, '反手引体向上'],
  [/\blat(?:eral)? pulldown\b|\bpulldown\b/gi, '高位下拉'],
  [/\bpull[- ]?over\b/gi, '仰卧拉举'],
  [/\bpull[- ]?apart\b/gi, '面拉展开'],
  [/\bpull[- ]?through\b/gi, '胯下后拉'],
  [/\brear delt(?:oid)? row\b/gi, '后束划船'],
  [/\bt-bar row\b/gi, 'T杆划船'],
  [/\bupright row\b/gi, '直立划船'],
  [/\bpendlay row\b/gi, '彭德雷划船'],
  [/\binverted row\b/gi, '反向划船'],
  [/\bseal row\b/gi, '海豹划船'],
  [/\bmeadows row\b/gi, '梅多斯划船'],
  [/\bhigh row\b/gi, '高位划船'],
  [/\blow row\b/gi, '低位划船'],
  [/\bwide row\b/gi, '宽距划船'],
  [/\brow\b/gi, '划船'],
  [/\bbench press\b/gi, '卧推'],
  [/\bfloor press\b/gi, '地板卧推'],
  [/\bchest press\b/gi, '推胸'],
  [/\bshoulder press\b/gi, '肩推'],
  [/\bmilitary press\b/gi, '实力推'],
  [/\barnold press\b/gi, '阿诺德推举'],
  [/\bpush press\b/gi, '借力推举'],
  [/\blandmine press\b/gi, '地雷管推举'],
  [/\boverhead press\b/gi, '过顶推举'],
  [/\bneck press\b/gi, '颈前推举'],
  [/\bleg press\b/gi, '腿举'],
  [/\bpress\b/gi, '推举'],
  [/\bpush[- ]?up\b/gi, '俯卧撑'],
  [/\bcross[- ]?over\b/gi, '夹胸'],
  [/\breverse fly\b/gi, '反向飞鸟'],
  [/\brear delt(?:oid)? fly\b/gi, '后束飞鸟'],
  [/\bpec deck\b/gi, '蝴蝶机夹胸'],
  [/\bfly(?:e)?\b/gi, '飞鸟/夹胸'],
  [/\blateral raise\b/gi, '侧平举'],
  [/\bside raise\b/gi, '侧平举'],
  [/\bfront raise\b/gi, '前平举'],
  [/\brear(?: delt)? raise\b/gi, '后束平举'],
  [/\by[- ]raise\b/gi, 'Y字举'],
  [/\bt[- ]raise\b/gi, 'T字举'],
  [/\bcalf raise\b/gi, '提踵'],
  [/\bleg raise\b/gi, '举腿'],
  [/\bknee raise\b/gi, '抬膝'],
  [/\bhip raise\b/gi, '抬髋'],
  [/\braise\b/gi, '举'],
  [/\bshrug\b/gi, '耸肩'],
  [/\bromanian deadlift\b/gi, '罗马尼亚硬拉'],
  [/\bsumo deadlift\b/gi, '相扑硬拉'],
  [/\brack pull\b/gi, '架上硬拉'],
  [/\bdeadlift\b/gi, '硬拉'],
  [/\bgoblet squat\b/gi, '高脚杯深蹲'],
  [/\bhack squat\b/gi, '哈克深蹲'],
  [/\bfront squat\b/gi, '前蹲'],
  [/\bback squat\b/gi, '后蹲'],
  [/\bsumo squat\b/gi, '相扑深蹲'],
  [/\bsplit squat\b/gi, '分腿蹲'],
  [/\bbox squat\b/gi, '箱式深蹲'],
  [/\bsissy squat\b/gi, '西斯深蹲'],
  [/\bzercher squat\b/gi, '泽奇深蹲'],
  [/\bfull squat\b/gi, '全蹲'],
  [/\bsquat\b/gi, '深蹲'],
  [/\bwalking lunge\b/gi, '行走箭步蹲'],
  [/\breverse lunge\b/gi, '后撤箭步蹲'],
  [/\bside lunge\b/gi, '侧箭步蹲'],
  [/\blunge\b/gi, '箭步蹲'],
  [/\bstep[- ]?up\b/gi, '登阶'],
  [/\bhip thrust\b/gi, '臀推'],
  [/\bglute bridge\b/gi, '臀桥'],
  [/\bkickback\b/gi, '后踢/踢肘'],
  [/\bhip abduction\b|\babduction\b/gi, '髋外展'],
  [/\bhip adduction\b|\badduction\b/gi, '髋内收'],
  [/\bclamshell\b/gi, '蚌壳开合'],
  [/\bgood morning\b/gi, '早安式体前屈'],
  [/\bhyperextension\b|\bback extension\b/gi, '背屈伸'],
  [/\bleg extension\b/gi, '腿屈伸'],
  [/\btriceps extension\b|\btricep extension\b/gi, '臂屈伸'],
  [/\bextension\b/gi, '伸展/屈伸'],
  [/\bhammer curl\b/gi, '锤式弯举'],
  [/\bzottman curl\b/gi, '佐特曼弯举'],
  [/\bdrag curl\b/gi, '拖拉弯举'],
  [/\bwrist curl\b/gi, '腕弯举'],
  [/\bleg curl\b/gi, '腿弯举'],
  [/\bhamstring curl\b/gi, '腘绳肌弯举'],
  [/\bcurl\b/gi, '弯举'],
  [/\bpushdown\b|\bpressdown\b/gi, '下压'],
  [/\bdip\b/gi, '臂屈伸/撑体'],
  [/\breverse crunch\b/gi, '反向卷腹'],
  [/\bbicycle crunch\b/gi, '自行车卷腹'],
  [/\bcrunch\b/gi, '卷腹'],
  [/\bsit[- ]?up\b/gi, '仰卧起坐'],
  [/\brussian twist\b/gi, '俄罗斯转体'],
  [/\btorso twist\b|\btwist\b/gi, '转体'],
  [/\bside plank\b/gi, '侧平板支撑'],
  [/\bplank\b/gi, '平板支撑'],
  [/\bwood chop(?:per)?\b/gi, '伐木转体'],
  [/\brollout\b|\broll[- ]?out\b/gi, '健腹轮滚动'],
  [/\bflutter kick(?:s)?\b/gi, '剪刀腿'],
  [/\bmountain climber(?:s)?\b/gi, '登山跑'],
  [/\bburpee(?:s)?\b/gi, '波比跳'],
  [/\bjump(?:ing)?\b/gi, '跳'],
  [/\bswing\b/gi, '摇摆'],
  [/\bsnatch\b/gi, '抓举'],
  [/\bclean\b/gi, '翻举'],
  [/\bjerk\b/gi, '挺举'],
  [/\bthruster\b/gi, '蹲推'],
  [/\bcarry\b|\bwalk\b/gi, '行走'],
  [/\bstretch\b/gi, '拉伸'],
  [/\bmobility\b/gi, '灵活性训练'],
  [/\brotation\b/gi, '旋转'],
  [/\bexternal rotation\b/gi, '外旋'],
  [/\binternal rotation\b/gi, '内旋'],
  [/\bflexion\b/gi, '屈曲'],
  [/\bcircle(?:s)?\b/gi, '环绕'],
  [/\bhold\b/gi, '静力保持'],
  [/\bkick(?:s)?\b/gi, '踢'],
  [/\bpull\b/gi, '拉'],
  [/\bpush\b/gi, '推'],

  // —— 部位/方向补漏词 ——
  [/\bupper chest\b/gi, '上胸'],
  [/\blower chest\b/gi, '下胸'],
  [/\bchest\b/gi, '胸部'],
  [/\bupper back\b/gi, '上背'],
  [/\blower back\b/gi, '下背'],
  [/\bmiddle back\b/gi, '中背'],
  [/\bback\b/gi, '背部'],
  [/\brear delt(?:oid)?\b/gi, '后束'],
  [/\bfront delt(?:oid)?\b/gi, '前束'],
  [/\bside delt(?:oid)?\b/gi, '中束'],
  [/\bdelt(?:oid)?\b/gi, '三角肌'],
  [/\bshoulder(?:s)?\b/gi, '肩部'],
  [/\btraps?\b|\btrapezius\b/gi, '斜方肌'],
  [/\blats?\b|\blatissimus\b/gi, '背阔肌'],
  [/\bbiceps?\b/gi, '二头肌'],
  [/\btriceps?\b/gi, '三头肌'],
  [/\bforearm(?:s)?\b/gi, '前臂'],
  [/\bwrist\b/gi, '手腕'],
  [/\bneck\b/gi, '颈部'],
  [/\bglutes?\b|\bglute\b/gi, '臀部'],
  [/\bhip(?:s)?\b/gi, '髋部'],
  [/\bquad(?:s|riceps)?\b/gi, '股四头'],
  [/\bhamstring(?:s)?\b/gi, '腘绳肌'],
  [/\bcalf\b|\bcalves\b/gi, '小腿'],
  [/\bthigh(?:s)?\b/gi, '大腿'],
  [/\bleg(?:s)?\b/gi, '腿部'],
  [/\babs?\b|\babdominal(?:s)?\b/gi, '腹部'],
  [/\boblique(?:s)?\b/gi, '腹斜肌'],
  [/\bcore\b/gi, '核心'],
  [/\bserratus\b/gi, '前锯肌'],
  [/\bfinger(?:s)?\b/gi, '手指'],
  [/\bside\b/gi, '侧'],
  [/\brear\b/gi, '后'],
  [/\bfront\b/gi, '前'],
  [/\bhigh\b/gi, '高位'],
  [/\blow\b/gi, '低位'],
  [/\bmid\b|\bmiddle\b/gi, '中位'],
  [/\bwide\b/gi, '宽距'],
  [/\bclose\b|\bnarrow\b/gi, '窄距'],
  [/\bdeep\b/gi, '深'],
  [/\bshort\b/gi, '短'],
  [/\blong\b/gi, '长'],
  [/\bdouble\b/gi, '双'],
  [/\bcross\b/gi, '交叉'],
  [/\bseated\b/gi, '坐姿'],
  [/\bfloor\b/gi, '地面'],
  [/\bbench\b/gi, '凳'],
  [/\bwall\b/gi, '靠墙'],
  [/\btowel\b/gi, '毛巾'],
  [/\bchair\b/gi, '椅子'],
  [/\bstep\b/gi, '踏板'],
  [/\breverse\b/gi, '反向'],
  [/\binverted\b/gi, '反向'],
  [/\bsuspended\b/gi, '悬吊'],
  [/\binner\b/gi, '内侧'],
  [/\bouter\b/gi, '外侧'],
  [/\bnarrow\b/gi, '窄'],
  [/\bstanding\b/gi, '站姿'],
  [/\bone\b/gi, '单'],
  [/\barm\b/gi, '臂'],
  [/\bhand\b/gi, '手'],
  [/\bknee\b/gi, '膝'],
  [/\bfoot\b|\bfeet\b/gi, '脚'],
  [/\bankle\b/gi, '踝'],
  [/\bhead\b/gi, '头'],
  [/\bbody\b/gi, '身体'],
  [/\btorso\b/gi, '躯干'],
  [/\bwaist\b/gi, '腰部'],
  [/\bspine\b/gi, '脊柱'],
  [/\bheel\b/gi, '脚跟'],
  [/\btoe(?:s)?\b/gi, '脚尖'],
  [/\bweight\b/gi, '负重'],
  [/\bpartner\b/gi, '双人'],
  [/\bself\b/gi, '自主'],
  [/\bpower\b/gi, '爆发'],
  [/\bspeed\b/gi, '快速'],
  [/\bslow\b/gi, '慢速'],
  [/\broller\b/gi, '滚轮'],
  [/\bbell\b/gi, '铃'],
  [/\brope\b/gi, '绳索'],
  [/\bbar\b/gi, '杆'],
  [/\bgrip\b/gi, '握']
];

const STOP_WORDS = new Set(['with', 'on', 'in', 'at', 'to', 'of', 'the', 'and', 'for', 'from', 'by', 'v', 'ii', 'iii', 'male', 'female', 'version']);

function hasChinese(str: string): boolean {
  return /[\u4e00-\u9fa5]/.test(str);
}

/**
 * 将英文动作名翻译为自然的中文健身动作名称。
 * 1) 若已是中文则直接返回；
 * 2) 优先命中高频精确词典；
 * 3) 否则通过最长短语替换引擎组合翻译，清理多余空格与停用词。
 */
export function translateExerciseNameToZh(rawName: string): string {
  if (!rawName || !rawName.trim()) return '未命名动作';
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (hasChinese(cleaned)) return cleaned;

  const key = cleaned.toLowerCase();
  if (EXACT_NAME_ZH[key]) {
    return EXACT_NAME_ZH[key];
  }

  // 去除括号版本后缀再查一次精确词典
  const noParenKey = key.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (EXACT_NAME_ZH[noParenKey]) {
    return EXACT_NAME_ZH[noParenKey];
  }

  // 使用占位符防止中文被后续规则二次匹配
  let work = ` ${cleaned} `;
  const tokens: string[] = [];
  for (const [regex, zh] of PHRASE_PATTERNS) {
    work = work.replace(regex, () => {
      const idx = tokens.length;
      tokens.push(zh);
      return ` __T${idx}__ `;
    });
  }

  // 重组片段并过滤英文常见停用词
  const parts = work
    .replace(/[()[\],/]+/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const out: string[] = [];
  for (const p of parts) {
    const m = /^__T(\d+)__$/.exec(p);
    if (m) {
      const val = tokens[Number(m[1])];
      // 去重相邻相同词（如 "绳索" + "绳索" 或 "反手" + "反手引体向上"）
      if (val && out[out.length - 1] !== val && !(out[out.length - 1] && val.includes(out[out.length - 1]))) {
        out.push(val);
      } else if (val && out[out.length - 1] && val.includes(out[out.length - 1])) {
        out[out.length - 1] = val;
      }
      continue;
    }
    if (STOP_WORDS.has(p.toLowerCase())) continue;
    if (/^[a-zA-Z]+$/.test(p) && p.length <= 2) continue;
    out.push(p);
  }

  // 把英文器械/未翻译词与中文顺滑拼接
  let result = '';
  for (const seg of out) {
    if (!result) {
      result = seg;
    } else if (/^[a-zA-Z0-9]+$/.test(seg) || /[a-zA-Z0-9]$/.test(result)) {
      result += ` ${seg}`;
    } else {
      result += seg;
    }
  }

  return result.trim() || cleaned;
}

export function translateEquipmentToZh(rawEquipment?: string): string {
  if (!rawEquipment) return '';
  const k = rawEquipment.trim().toLowerCase();
  if (k.includes('barbell') || k.includes('ez barbell') || k.includes('olympic')) return '杠铃';
  if (k.includes('kettlebell')) return '壶铃';
  if (k.includes('dumbbell')) return '哑铃';
  if (k.includes('cable') || k.includes('rope')) return '绳索';
  if (k.includes('smith')) return '史密斯机';
  if (k.includes('leverage') || k.includes('machine') || k.includes('sled') || k.includes('assisted')) return '器械';
  if (k.includes('band')) return '弹力带';
  if (k.includes('body weight') || k.includes('bodyweight')) return '自重';
  return getEquipmentLabel(rawEquipment);
}

/**
 * 3) 精细解剖肌群智能分类器：
 * 结合 exercises-dataset 的 target / secondary_muscles / bodyPart 与动作名称语义，
 * 精确拆分至 25 个细化部位（含三角肌前/中/后束、上斜方肌/中下斜方肌/菱形肌、上/中/下胸等）。
 */
function mapRawMuscleString(raw?: string | null): FineMuscleId[] {
  if (!raw) return [];
  const k = raw.trim().toLowerCase();
  if (k.includes('upper chest') || k.includes('clavicular')) return ['upper_chest'];
  if (k.includes('lower chest')) return ['lower_chest'];
  if (k.includes('pectoral') || k.includes('chest')) return ['mid_chest'];
  if (k.includes('serratus')) return ['serratus'];
  if (k.includes('rear delt') || k.includes('posterior delt')) return ['rear_delts'];
  if (k.includes('lateral delt') || k.includes('side delt') || k.includes('middle delt')) return ['side_delts'];
  if (k.includes('anterior delt') || k.includes('front delt')) return ['front_delts'];
  if (k.includes('delt') || k.includes('shoulder')) return ['front_delts', 'side_delts'];
  if (k.includes('upper trap') || k.includes('levator')) return ['upper_traps'];
  if (k.includes('lower trap') || k.includes('middle trap')) return ['mid_lower_traps'];
  if (k.includes('trap')) return ['upper_traps', 'mid_lower_traps'];
  if (k.includes('rhomboid')) return ['rhomboids'];
  if (k.includes('lat')) return ['lats'];
  if (k.includes('upper back')) return ['mid_lower_traps', 'rhomboids'];
  if (k.includes('spine') || k.includes('lower back') || k.includes('erector')) return ['lower_back'];
  if (k.includes('brachialis') || k.includes('brachioradialis')) return ['brachialis'];
  if (k.includes('bicep')) return ['biceps'];
  if (k.includes('tricep')) return ['triceps'];
  if (k.includes('forearm') || k.includes('wrist')) return ['forearms'];
  if (k.includes('oblique')) return ['obliques'];
  if (k.includes('lower ab')) return ['lower_abs'];
  if (k.includes('upper ab')) return ['upper_abs'];
  if (k.includes('ab') || k.includes('core') || k.includes('waist')) return ['upper_abs', 'lower_abs'];
  if (k.includes('glute med') || k.includes('abductor')) return ['glute_med'];
  if (k.includes('glute')) return ['glutes'];
  if (k.includes('quad')) return ['quads'];
  if (k.includes('hamstring')) return ['hamstrings'];
  if (k.includes('adductor')) return ['adductors'];
  if (k.includes('calve') || k.includes('calf') || k.includes('soleus') || k.includes('gastroc')) return ['calves'];
  return [];
}

export function classifyFineMuscles(params: {
  name: string;
  target?: string;
  secondaryRaw?: string[];
  bodyPart?: string;
}): { primaryMuscles: FineMuscleId[]; secondaryMuscles: FineMuscleId[] } {
  const n = params.name.toLowerCase();
  const target = (params.target || '').toLowerCase();
  const bodyPart = (params.bodyPart || '').toLowerCase();

  const primary = new Set<FineMuscleId>();
  const secondary = new Set<FineMuscleId>();

  // --- 先从原始 target / secondary_muscles 建立基准 ---
  for (const id of mapRawMuscleString(target)) primary.add(id);
  for (const raw of params.secondaryRaw || []) {
    for (const id of mapRawMuscleString(raw)) secondary.add(id);
  }

  // --- 再用动作名称解剖关键词做精细拆分覆盖 ---
  // 胸部上/中/下细化
  if (bodyPart.includes('chest') || target.includes('pectoral') || /\b(bench press|chest press|chest fly|crossover|push[- ]?up|pec deck)\b/.test(n)) {
    if (/\b(incline|low fly|low to high|low cable)\b/.test(n)) {
      primary.delete('mid_chest');
      primary.delete('lower_chest');
      primary.add('upper_chest');
      secondary.add('mid_chest');
      secondary.add('front_delts');
    } else if (/\b(decline|high fly|high to low|dip|high cable)\b/.test(n)) {
      primary.delete('mid_chest');
      primary.delete('upper_chest');
      primary.add('lower_chest');
      secondary.add('mid_chest');
      secondary.add('triceps');
    } else if (primary.has('mid_chest') && !/\b(incline|decline)\b/.test(n)) {
      secondary.add('upper_chest');
    }
    if (/\b(serratus|pullover|push[- ]?up plus|scapular push)\b/.test(n)) {
      secondary.add('serratus');
    }
  }

  // 肩部前/中/后束细化
  if (/\b(rear delt|face pull|reverse fly|bent[- ]?over.*raise|lying.*rear|reverse pec deck|band pull apart)\b/.test(n)) {
    primary.delete('front_delts');
    primary.delete('side_delts');
    primary.add('rear_delts');
    secondary.add('mid_lower_traps');
    secondary.add('rhomboids');
  } else if (/\b(lateral raise|side raise|side lateral|leaning lateral)\b/.test(n)) {
    primary.delete('front_delts');
    primary.add('side_delts');
    secondary.add('upper_traps');
  } else if (/\b(front raise|front delt|overhead press|military press|shoulder press|arnold press|pike push|handstand push)\b/.test(n)) {
    primary.add('front_delts');
    if (/\b(overhead press|military press|shoulder press|arnold press|pike push|handstand)\b/.test(n)) {
      secondary.add('side_delts');
      secondary.add('triceps');
      secondary.add('upper_traps');
    }
  }

  // 斜方肌上束 vs 中下束 vs 菱形肌细化
  if (/\b(shrug|upright row)\b/.test(n)) {
    primary.delete('mid_lower_traps');
    primary.add('upper_traps');
    if (/\bupright row\b/.test(n)) {
      secondary.add('side_delts');
    }
  } else if (/\b(y[- ]?raise|prone y|scapular|lower trap|face pull)\b/.test(n)) {
    primary.delete('upper_traps');
    primary.add('mid_lower_traps');
    secondary.add('rhomboids');
  } else if (/\b(row|retraction|t[- ]?raise|prone t|reverse fly)\b/.test(n) && (bodyPart.includes('back') || target.includes('upper back') || target.includes('lat') || /\b(row|t[- ]?raise)\b/.test(n))) {
    if (/\b(chest supported|wide|incline row|t-bar|high row|rear delt row)\b/.test(n)) {
      primary.add('mid_lower_traps');
      primary.add('rhomboids');
      secondary.add('rear_delts');
    } else if (!/\b(straight[- ]arm)\b/.test(n)) {
      secondary.add('rhomboids');
      secondary.add('mid_lower_traps');
    }
    primary.delete('upper_traps');
  }

  // 背阔肌 & 竖脊肌
  if (/\b(pull[- ]?up|chin[- ]?up|pulldown|straight[- ]arm pulldown)\b/.test(n)) {
    primary.add('lats');
    secondary.add('mid_lower_traps');
    secondary.add('biceps');
  }
  if (/\b(hyperextension|back extension|good morning|superman|rack pull)\b/.test(n)) {
    primary.add('lower_back');
    secondary.add('glutes');
    secondary.add('hamstrings');
  }

  // 肱肌（锤式 / 反握弯举）
  if (/\b(hammer curl|cross body hammer|neutral.*curl|reverse curl|zottman)\b/.test(n)) {
    primary.add('brachialis');
    secondary.add('forearms');
  }

  // 臀中肌 vs 臀大肌
  if (/\b(abduction|clamshell|fire hydrant|side[- ]?lying leg|monster walk|lateral band walk)\b/.test(n)) {
    primary.delete('glutes');
    primary.add('glute_med');
    secondary.add('glutes');
  }

  // 前锯肌
  if (/\b(serratus|pullover|ab wheel|rollout|push[- ]?up plus)\b/.test(n)) {
    if (/\bserratus\b/.test(n)) primary.add('serratus');
    else secondary.add('serratus');
  }

  // 上腹 vs 下腹细化
  if (/\b(leg raise|knee raise|reverse crunch|flutter kick|scissor|hanging.*raise|dead bug|v[- ]?up|dragon flag)\b/.test(n)) {
    primary.delete('upper_abs');
    primary.add('lower_abs');
    secondary.add('upper_abs');
  } else if (/\b(crunch|sit[- ]?up)\b/.test(n) && !/\b(oblique|side|bicycle|russian)\b/.test(n)) {
    primary.delete('lower_abs');
    primary.add('upper_abs');
  }
  if (/\b(russian twist|side plank|wood chop|oblique|side bend|bicycle crunch|windmill)\b/.test(n)) {
    primary.add('obliques');
  }

  // 清理协同与主练重复项
  for (const p of primary) {
    secondary.delete(p);
  }

  // 兜底：若仍为空，按 bodyPart 给合理细化默认
  if (primary.size === 0) {
    if (bodyPart.includes('chest')) primary.add('mid_chest');
    else if (bodyPart.includes('back')) primary.add('lats');
    else if (bodyPart.includes('shoulder')) {
      primary.add('front_delts');
      primary.add('side_delts');
    } else if (bodyPart.includes('neck')) primary.add('upper_traps');
    else if (bodyPart.includes('upper arm')) primary.add('biceps');
    else if (bodyPart.includes('lower arm')) primary.add('forearms');
    else if (bodyPart.includes('upper leg')) primary.add('quads');
    else if (bodyPart.includes('lower leg')) primary.add('calves');
    else if (bodyPart.includes('waist')) primary.add('upper_abs');
  }

  return {
    primaryMuscles: Array.from(primary),
    secondaryMuscles: Array.from(secondary)
  };
}

/**
 * 4) 统一双语 + 细化肌群 + 口语别名 多词 AND 检索引擎
 */
const QUERY_SYNONYMS: Record<string, string[]> = {
  肩膀: ['肩', '三角肌', '前束', '中束', '后束', 'shoulder', 'delt'],
  三角肌: ['三角肌前束', '三角肌中束', '三角肌后束', 'delt', 'shoulder'],
  前束: ['三角肌前束', 'anterior', 'front delt'],
  中束: ['三角肌中束', 'lateral', 'side delt'],
  后束: ['三角肌后束', 'rear delt', 'face pull', 'reverse fly'],
  斜方: ['上斜方肌', '中下斜方肌', 'trap', 'shrug'],
  斜方肌: ['上斜方肌', '中下斜方肌', 'trap', 'shrug'],
  上斜方: ['上斜方肌', 'upper trap', 'shrug', '耸肩'],
  中斜方: ['中下斜方肌', '菱形肌', 'mid_lower_traps'],
  下斜方: ['中下斜方肌', 'lower trap'],
  菱形: ['菱形肌', 'rhomboid'],
  背阔: ['背阔肌', 'lat', 'pulldown', 'pull-up', '引体', '下拉'],
  竖脊肌: ['下背/竖脊肌', '下背', 'erector', 'back extension', 'hard'],
  下背: ['下背/竖脊肌', 'lower back', 'spine', '山羊挺身'],
  上胸: ['上胸', 'incline', '上斜'],
  中胸: ['中胸', '平板', 'flat'],
  下胸: ['下胸', 'decline', '下斜', '双杠'],
  胸中缝: ['夹胸', '飞鸟', 'fly', 'crossover'],
  二头: ['肱二头肌', 'bicep', '弯举', 'curl'],
  肱肌: ['肱肌', 'brachialis', 'hammer', '锤式'],
  三头: ['肱三头肌', 'tricep', '下压', '臂屈伸', 'pushdown'],
  小臂: ['前臂肌群', 'forearm', '腕'],
  大腿前: ['股四头肌', 'quad'],
  大腿前侧: ['股四头肌', 'quad'],
  股四: ['股四头肌', 'quad'],
  大腿后: ['腘绳肌', 'hamstring'],
  大腿后侧: ['腘绳肌', 'hamstring'],
  腘绳: ['腘绳肌', 'hamstring'],
  翘臀: ['臀大肌', '臀中肌', 'glute', '臀推', '臀桥'],
  臀部: ['臀大肌', '臀中肌', 'glute'],
  臀: ['臀大肌', '臀中肌', 'glute'],
  上腹: ['上腹直肌', 'crunch', '卷腹'],
  下腹: ['下腹直肌', 'leg raise', '举腿', '反向卷腹'],
  侧腹: ['腹斜肌', 'oblique'],
  人鱼线: ['腹斜肌', 'oblique'],
  腹肌: ['上腹直肌', '下腹直肌', '腹斜肌', 'abs', 'core'],
  鲨鱼线: ['前锯肌', 'serratus'],
  蝴蝶机: ['夹胸', '飞鸟', 'pec deck', 'seated fly', 'reverse fly']
};

export interface SearchableExerciseFields {
  name: string;
  englishName?: string;
  equipment?: string;
  equipmentZh?: string;
  notes?: string;
  target?: string;
  bodyPart?: string;
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
}

export function matchesExerciseSearch(rawQuery: string, ex: SearchableExerciseFields): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const expandedPrimary = expandLegacyMuscleIds(ex.primaryMuscles);
  const expandedSecondary = expandLegacyMuscleIds(ex.secondaryMuscles);
  const muscleLabels = [...expandedPrimary, ...expandedSecondary]
    .map((m) => ANATOMY_MUSCLE_LABELS[m])
    .join(' ');
  const equipZh = ex.equipmentZh || getEquipmentLabel(ex.equipment);

  const haystack = [
    ex.name,
    ex.englishName || '',
    ex.equipment || '',
    equipZh,
    ex.notes || '',
    ex.target || '',
    ex.bodyPart || '',
    muscleLabels,
    expandedPrimary.join(' '),
    expandedSecondary.join(' ')
  ]
    .join(' ')
    .toLowerCase();

  // 空格分隔多关键词：每个关键词或其同义词组至少命中一项
  return tokens.every((tok) => {
    if (haystack.includes(tok)) return true;
    const syns = QUERY_SYNONYMS[tok];
    if (syns && syns.some((s) => haystack.includes(s.toLowerCase()))) {
      return true;
    }
    return false;
  });
}
