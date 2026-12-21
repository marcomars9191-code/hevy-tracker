import {
  ANATOMY_MUSCLE_LABELS,
  ConcreteMuscleGroup,
  MUSCLE_GROUP_LABELS,
  MuscleId
} from '../types/workout';

/**
 * 器械中文标签映射
 */
export const EQUIPMENT_ZH_LABELS: Record<string, string> = {
  BARBELL: '杠铃',
  DUMBBELL: '哑铃',
  CABLE: '绳索',
  MACHINE: '器械',
  BODYWEIGHT: '自重',
  BAND: '弹力带',
  KETTLEBELL: '壶铃'
};

export function getEquipmentZhLabel(equipment?: string): string {
  if (!equipment) return '自重';
  const k = equipment.toUpperCase().trim();
  return EQUIPMENT_ZH_LABELS[k] || equipment;
}

/**
 * exercises-dataset 原始 target / body_part 英文 -> 中文映射
 */
const DATASET_TARGET_ZH: Record<string, string> = {
  pectorals: '胸大肌',
  chest: '胸部',
  lats: '背阔肌',
  'upper back': '菱形肌/上背',
  back: '背部',
  traps: '斜方肌',
  spine: '下背/竖脊肌',
  'lower back': '下背/竖脊肌',
  delts: '三角肌',
  shoulders: '三角肌',
  'rear delts': '三角肌后束',
  'serratus anterior': '前锯肌',
  'levator scapulae': '肩胛提肌/上斜方',
  biceps: '肱二头肌',
  triceps: '肱三头肌',
  forearms: '前臂肌群',
  abs: '腹直肌',
  core: '核心',
  waist: '核心/腰腹',
  obliques: '腹斜肌',
  glutes: '臀大肌',
  quads: '股四头肌',
  hamstrings: '腘绳肌',
  adductors: '大腿内收肌',
  abductors: '臀中/小肌',
  calves: '小腿肌群',
  'cardiovascular system': '心肺/全身'
};

export function getDatasetTargetZh(target?: string): string {
  if (!target) return '';
  const k = target.toLowerCase().trim();
  return DATASET_TARGET_ZH[k] || target;
}

/**
 * 高频经典动作精准中文译名表（优先命中，避免机械直译）
 */
const EXACT_EXERCISE_ZH: Record<string, string> = {
  // 胸部
  'barbell bench press': '杠铃平板卧推',
  'barbell incline bench press': '杠铃上斜卧推',
  'barbell decline bench press': '杠铃下斜卧推',
  'barbell close grip bench press': '窄握杠铃卧推',
  'barbell wide grip bench press': '宽握杠铃卧推',
  'barbell reverse grip bench press': '反握杠铃卧推',
  'dumbbell bench press': '哑铃平板卧推',
  'dumbbell incline bench press': '上斜哑铃卧推',
  'dumbbell decline bench press': '下斜哑铃卧推',
  'dumbbell fly': '哑铃平板飞鸟',
  'dumbbell incline fly': '上斜哑铃飞鸟',
  'dumbbell decline fly': '下斜哑铃飞鸟',
  'dumbbell pullover': '哑铃仰卧直臂上拉',
  'cable standing fly': '站姿绳索夹胸',
  'cable chest fly': '绳索夹胸',
  'cable crossover': '龙门架绳索夹胸',
  'cable middle fly': '中位绳索夹胸',
  'cable low fly': '低位上斜绳索夹胸',
  'cable high fly': '高位下斜绳索夹胸',
  'cable incline fly': '上斜绳索飞鸟',
  'cable decline fly': '下斜绳索飞鸟',
  'cable bench press': '绳索卧推',
  'lever chest press': '器械坐姿推胸',
  'lever incline chest press': '器械上斜推胸',
  'lever seated fly': '蝴蝶机夹胸',
  'chest dip': '双杠臂屈伸（偏胸）',
  'push-up': '俯卧撑',
  'push up': '俯卧撑',
  'incline push-up': '上斜俯卧撑',
  'decline push-up': '下斜俯卧撑',
  'diamond push-up': '钻石俯卧撑',
  'archer push-up': '弓箭手俯卧撑',
  'wide hand push-up': '宽距俯卧撑',
  'smith bench press': '史密斯机平板卧推',
  'smith incline bench press': '史密斯机上斜卧推',
  'smith decline bench press': '史密斯机下斜卧推',

  // 背部 & 斜方肌
  'alternate lateral pulldown': '交替高位下拉',
  'archer pull up': '弓箭手引体向上',
  'archer pull-up': '弓箭手引体向上',
  'assisted parallel close grip pull-up': '辅助对握窄距引体向上',
  'assisted pull-up': '辅助引体向上',
  'assisted standing chin-up': '辅助站姿反握引体向上',
  'assisted standing pull-up': '辅助站姿引体向上',
  'pull-up': '引体向上',
  'pull up': '引体向上',
  'chin-up': '反握引体向上',
  'chin up': '反握引体向上',
  'wide grip pull-up': '宽握引体向上',
  'close grip pull-up': '窄握引体向上',
  'weighted pull-up': '负重引体向上',
  'weighted chin-up': '负重反握引体向上',
  'cable lat pulldown': '绳索高位下拉',
  'cable pulldown': '高位下拉',
  'cable one arm pulldown': '单臂高位下拉',
  'cable one arm lateral pulldown': '单臂高位下拉',
  'cable close grip pulldown': '窄握高位下拉',
  'cable wide grip pulldown': '宽握高位下拉',
  'cable reverse grip pulldown': '反握高位下拉',
  'cable straight arm pulldown': '直臂绳索下压',
  'cable seated row': '坐姿绳索划船',
  'seated cable row': '坐姿绳索划船',
  'cable seated wide-grip row': '宽握坐姿绳索划船',
  'cable seated one arm row': '单臂坐姿绳索划船',
  'cable one arm bent over row': '单臂俯身绳索划船',
  'barbell bent over row': '杠铃俯身划船',
  'barbell pendlay row': '潘德雷杠铃划船',
  'barbell reverse grip bent over row': '反握杠铃俯身划船',
  'barbell t-bar row': 'T 杆划船',
  'lever t-bar row': '器械 T 杆划船',
  'lever seated row': '器械坐姿划船',
  'lever high row': '器械高位划船',
  'lever pulldown': '器械高位下拉',
  'dumbbell incline row': '上斜凳胸部支撑哑铃划船',
  'chest supported dumbbell row': '胸部支撑哑铃划船',
  'dumbbell bent over row': '哑铃俯身划船',
  'dumbbell one arm row': '单臂哑铃划船',
  'dumbbell one arm bent-over row': '单臂俯身哑铃划船',
  'dumbbell seal row': '海豹卧哑铃划船',
  'inverted row': '反向划船（澳式引体）',
  'barbell shrug': '杠铃耸肩',
  'barbell behind the back shrug': '杠铃颈后耸肩',
  'dumbbell shrug': '哑铃耸肩',
  'dumbbell incline shrug': '上斜俯身哑铃耸肩（中下斜方）',
  'cable shrug': '绳索耸肩',
  'smith shrug': '史密斯机耸肩',
  'lever shrug': '器械耸肩',
  'trap bar shrug': '六角杠耸肩',
  'barbell deadlift': '杠铃传统硬拉',
  'barbell sumo deadlift': '杠铃相扑硬拉',
  'trap bar deadlift': '六角杠硬拉',
  'barbell rack pull': '杠铃架上拉',
  'back extension on exercise ball': '瑜伽球背部伸展',
  hyperextension: '山羊挺身（背部伸展）',
  'barbell good morning': '杠铃早安式体前屈',
  'band pull apart': '弹力带拉背（后束/中下斜方）',
  'scapular pull-up': '肩胛引体向上（中下斜方）',
  superman: '超人式背部伸展',

  // 肩部 & 三角肌前/中/后束 & 肩袖
  'barbell standing overhead press': '站姿杠铃推举',
  'barbell overhead press': '杠铃过头推举',
  'barbell military press': '杠铃军事推举',
  'barbell seated overhead press': '坐姿杠铃推举',
  'barbell behind neck press': '杠铃颈后推举',
  'barbell upright row': '杠铃直立划船',
  'barbell front raise': '杠铃前平举',
  'dumbbell seated shoulder press': '坐姿哑铃推肩',
  'dumbbell standing shoulder press': '站姿哑铃推肩',
  'dumbbell arnold press': '阿诺德哑铃推肩',
  'dumbbell lateral raise': '哑铃侧平举',
  'dumbbell seated lateral raise': '坐姿哑铃侧平举',
  'dumbbell incline lateral raise': '上斜单臂哑铃侧平举',
  'dumbbell front raise': '哑铃前平举',
  'dumbbell rear lateral raise': '俯身哑铃后束飞鸟',
  'dumbbell bent over reverse fly': '俯身哑铃反向飞鸟',
  'dumbbell upright row': '哑铃直立划船',
  'dumbbell cuban press': '古巴哑铃推举（肩袖）',
  'dumbbell y-raise': '哑铃 Y 字举（中下斜方）',
  'cable lateral raise': '绳索侧平举',
  'cable one arm lateral raise': '单臂绳索侧平举',
  'cable front raise': '绳索前平举',
  'cable face pull': '绳索面拉',
  'cable rear delt row (with rope)': '绳索面拉/后束划船',
  'cable rear delt row': '绳索后束划船',
  'cable rear delt fly': '绳索后束反向飞鸟',
  'cable external rotation': '绳索肩外旋（肩袖）',
  'cable internal rotation': '绳索肩内旋（肩袖）',
  'cable upright row': '绳索直立划船',
  'lever shoulder press': '器械坐姿推肩',
  'lever lateral raise': '器械侧平举',
  'lever reverse fly': '蝴蝶机反向飞鸟（后束）',
  'smith shoulder press': '史密斯机推肩',
  'smith behind neck press': '史密斯机颈后推举',
  'smith upright row': '史密斯机直立划船',
  'pike push-up': '派克俯卧撑（偏肩）',
  'handstand push-up': '倒立俯卧撑',
  'face pull': '面拉',

  // 腿部与臀部
  'barbell full squat': '杠铃全深蹲',
  'barbell squat': '杠铃深蹲',
  'barbell front squat': '杠铃前蹲',
  'barbell hack squat': '杠铃哈克深蹲',
  'barbell split squat': '杠铃分腿蹲',
  'barbell lunge': '杠铃箭步蹲',
  'barbell romanian deadlift': '杠铃罗马尼亚硬拉 (RDL)',
  'barbell stiff leg deadlift': '杠铃直腿硬拉',
  'barbell hip thrust': '杠铃臀推',
  'barbell glute bridge': '杠铃臀桥',
  'barbell standing calf raise': '杠铃站姿提踵',
  'dumbbell goblet squat': '哑铃高脚杯深蹲',
  'dumbbell bulgarian split squat': '哑铃保加利亚分腿蹲',
  'dumbbell lunge': '哑铃箭步蹲',
  'dumbbell walking lunge': '哑铃行走箭步蹲',
  'dumbbell romanian deadlift': '哑铃罗马尼亚硬拉',
  'dumbbell step-up': '哑铃登箱',
  'dumbbell calf raise': '哑铃提踵',
  'kettlebell goblet squat': '壶铃高脚杯深蹲',
  'kettlebell swing': '壶铃摇摆',
  'lever leg press': '器械腿举（倒蹬）',
  'sled 45° leg press': '45° 倒蹬腿举',
  'sled hack squat': '哈克深蹲机',
  'lever leg extension': '器械坐姿腿屈伸',
  'lever lying leg curl': '俯卧器械腿弯举',
  'lever seated leg curl': '坐姿器械腿弯举',
  'lever standing leg curl': '站姿器械腿弯举',
  'lever seated hip abduction': '器械坐姿髋外展（臀中肌）',
  'lever seated hip adduction': '器械坐姿髋内收',
  'lever standing calf raise': '器械站姿提踵',
  'lever seated calf raise': '器械坐姿提踵（比目鱼肌）',
  'bodyweight squat': '自重深蹲',
  'pistol squat': '单腿深蹲（手枪蹲）',
  'nordic curl': '北欧腿弯举',
  'glute bridge': '臀桥',
  'hip thrust': '臀推',
  clamshell: '蚌式开合（臀中肌）',
  'donkey kick': '驴踢（臀大肌）',
  'fire hydrant': '消防栓侧抬腿（臀中肌）',
  'calf raise': '提踵',

  // 手臂
  'barbell curl': '杠铃弯举',
  'barbell preacher curl': '杠铃牧师凳弯举',
  'barbell reverse curl': '反握杠铃弯举（肱桡肌）',
  'barbell drag curl': '杠铃拖曳弯举',
  'barbell wrist curl': '杠铃正握腕弯举（前臂）',
  'barbell reverse wrist curl': '杠铃反握腕弯举（前臂）',
  'ez barbell curl': 'EZ 曲杆弯举',
  'ez barbell preacher curl': 'EZ 曲杆牧师凳弯举',
  'ez barbell skullcrusher': 'EZ 曲杆仰卧臂屈伸',
  'barbell lying triceps extension': '杠铃仰卧臂屈伸（碎颅者）',
  'dumbbell curl': '哑铃弯举',
  'dumbbell alternate biceps curl': '哑铃交替二头弯举',
  'dumbbell hammer curl': '哑铃锤式弯举（肱肌）',
  'dumbbell incline curl': '上斜哑铃弯举',
  'dumbbell concentration curl': '哑铃集中弯举',
  'dumbbell preacher curl': '哑铃牧师凳弯举',
  'dumbbell zottman curl': '佐特曼哑铃弯举',
  'dumbbell reverse curl': '反握哑铃弯举',
  'dumbbell kickback': '哑铃俯身三头臂屈伸',
  'dumbbell lying triceps extension': '哑铃仰卧臂屈伸',
  'dumbbell overhead triceps extension': '哑铃过头臂屈伸',
  'dumbbell wrist curl': '哑铃腕弯举',
  'cable curl': '绳索弯举',
  'cable hammer curl': '绳索锤式弯举',
  'cable pushdown': '绳索三头下压',
  'cable triceps pushdown': '绳索三头下压',
  'cable rope pushdown': '双头绳索三头下压',
  'cable overhead triceps extension': '绳索过头三头臂屈伸',
  'cable reverse curl': '反握绳索弯举',
  'tricep dip': '双杠臂屈伸（偏三头）',
  'bench dip': '凳上臂屈伸',
  'farmers walk': '农夫行走（前臂/斜方）',
  "farmer's walk": '农夫行走（前臂/斜方）',

  // 核心
  'hanging leg raise': '悬垂举腿（下腹）',
  'hanging knee raise': '悬垂屈膝抬腿（下腹）',
  'lying leg raise': '仰卧举腿（下腹）',
  'reverse crunch': '反向卷腹（下腹）',
  '3/4 sit-up': '3/4 仰卧起坐',
  'sit-up': '仰卧起坐',
  crunch: '卷腹',
  'cable crunch': '绳索跪姿卷腹',
  'cable wood chop': '绳索伐木（腹斜肌）',
  'russian twist': '俄罗斯转体（腹斜肌）',
  'bicycle crunch': '空中自行车卷腹',
  'air bike': '空中自行车卷腹',
  plank: '平板支撑',
  'side plank': '侧平板支撑（腹斜肌）',
  'ab wheel rollout': '健腹轮滚动',
  'wheel rollout': '健腹轮滚动',
  'dead bug': '死虫式核心训练',
  'bird dog': '鸟狗式核心稳定',
  'mountain climber': '登山跑',
  'flutter kicks': '仰卧交替打腿（下腹）',
  '45° side bend': '45° 侧屈腹（腹斜肌）',
  'pallof press': '帕洛夫抗旋推举',
  'dragon flag': '龙旗',
  'v-up': 'V 字两头起',
  'l-sit': 'L 字支撑'
};

/**
 * 按短语长度降序排列的健身术语复合词典（用于 1,324 个动作的离线全量中文化）
 */
const FITNESS_PHRASES_ZH: Array<[string, string]> = [
  ['on exercise ball', '（瑜伽球）'],
  ['on stability ball', '（瑜伽球）'],
  ['on bosu ball', '（波速球）'],
  ['on bench', '（卧推凳）'],
  ['on floor', '（地面）'],
  ['on mat', '（垫上）'],
  ['with rope', '（绳索）'],
  ['with towel', '（毛巾）'],
  ['with band', '（弹力带）'],
  ['with bands', '（弹力带）'],
  ['with dumbbell', '（哑铃）'],
  ['with barbell', '（杠铃）'],
  ['with chain', '（铁链）'],
  ['with chains', '（铁链）'],
  ['with medicine ball', '（药球）'],
  ['against wall', '靠墙'],
  ['behind the back', '背后'],
  ['behind neck', '颈后'],
  ['behind head', '脑后'],
  ['parallel close grip', '对握窄距'],
  ['medium grip', '中握距'],
  ['wide grip', '宽握'],
  ['wide-grip', '宽握'],
  ['close grip', '窄握'],
  ['close-grip', '窄握'],
  ['narrow grip', '窄握'],
  ['reverse grip', '反握'],
  ['reverse-grip', '反握'],
  ['underhand grip', '反握'],
  ['overhand grip', '正握'],
  ['neutral grip', '对握'],
  ['parallel grip', '对握'],
  ['mixed grip', '正反握'],
  ['mixed-grip', '正反握'],
  ['ez barbell', 'EZ 曲杆'],
  ['ez-barbell', 'EZ 曲杆'],
  ['ez bar', 'EZ 曲杆'],
  ['olympic barbell', '奥杆'],
  ['trap bar', '六角杠'],
  ['t-bar', 'T 杆'],
  ['v-bar', 'V 把'],
  ['medicine ball', '药球'],
  ['stability ball', '瑜伽球'],
  ['exercise ball', '瑜伽球'],
  ['bosu ball', '波速球'],
  ['resistance band', '弹力带'],
  ['roller', '滚轮'],
  ['chest supported', '胸部支撑'],
  ['chest-supported', '胸部支撑'],
  ['bent over', '俯身'],
  ['bent-over', '俯身'],
  ['straight arm', '直臂'],
  ['straight-arm', '直臂'],
  ['straight leg', '直腿'],
  ['straight-leg', '直腿'],
  ['stiff leg', '直腿'],
  ['stiff-leg', '直腿'],
  ['single leg', '单腿'],
  ['single-leg', '单腿'],
  ['one leg', '单腿'],
  ['one-leg', '单腿'],
  ['single arm', '单臂'],
  ['single-arm', '单臂'],
  ['one arm', '单臂'],
  ['one-arm', '单臂'],
  ['two arm', '双臂'],
  ['two-arm', '双臂'],
  ['alternating', '交替'],
  ['alternate', '交替'],
  ['side lying', '侧卧'],
  ['side-lying', '侧卧'],
  ['face down', '俯卧'],
  ['face-down', '俯卧'],
  ['cross body', '交叉'],
  ['cross-body', '交叉'],
  ['high to low', '高位下拉式'],
  ['low to high', '低位上拉式'],
  ['bulgarian split squat', '保加利亚分腿蹲'],
  ['romanian deadlift', '罗马尼亚硬拉'],
  ['sumo deadlift', '相扑硬拉'],
  ['lateral pulldown', '高位下拉'],
  ['lat pulldown', '高位下拉'],
  ['overhead press', '过头推举'],
  ['shoulder press', '推肩'],
  ['military press', '军事推举'],
  ['arnold press', '阿诺德推肩'],
  ['bench press', '卧推'],
  ['chest press', '推胸'],
  ['floor press', '地面卧推'],
  ['push press', '借力推举'],
  ['cuban press', '古巴推举'],
  ['landmine press', '地雷管推举'],
  ['lateral raise', '侧平举'],
  ['front raise', '前平举'],
  ['rear delt row', '后束划船'],
  ['rear delt fly', '后束反向飞鸟'],
  ['rear delt raise', '后束飞鸟'],
  ['reverse fly', '反向飞鸟'],
  ['external rotation', '肩外旋'],
  ['internal rotation', '肩内旋'],
  ['upright row', '直立划船'],
  ['face pull', '面拉'],
  ['pull apart', '水平拉背'],
  ['back extension', '背部伸展'],
  ['good morning', '早安式体前屈'],
  ['leg extension', '腿屈伸'],
  ['leg curl', '腿弯举'],
  ['leg press', '倒蹬腿举'],
  ['split squat', '分腿蹲'],
  ['hack squat', '哈克深蹲'],
  ['goblet squat', '高脚杯深蹲'],
  ['front squat', '前蹲'],
  ['back squat', '后蹲'],
  ['full squat', '全深蹲'],
  ['sumo squat', '相扑深蹲'],
  ['box squat', '箱式深蹲'],
  ['sissy squat', '西斯深蹲'],
  ['walking lunge', '行走箭步蹲'],
  ['reverse lunge', '后撤箭步蹲'],
  ['side lunge', '侧箭步蹲'],
  ['hip thrust', '臀推'],
  ['glute bridge', '臀桥'],
  ['hip abduction', '髋外展'],
  ['hip adduction', '髋内收'],
  ['calf raise', '提踵'],
  ['hammer curl', '锤式弯举'],
  ['preacher curl', '牧师凳弯举'],
  ['concentration curl', '集中弯举'],
  ['reverse curl', '反握弯举'],
  ['wrist curl', '腕弯举'],
  ['spider curl', '蜘蛛弯举'],
  ['drag curl', '拖曳弯举'],
  ['zottman curl', '佐特曼弯举'],
  ['biceps curl', '二头弯举'],
  ['bicep curl', '二头弯举'],
  ['triceps extension', '三头臂屈伸'],
  ['tricep extension', '三头臂屈伸'],
  ['skullcrusher', '仰卧臂屈伸'],
  ['skull crusher', '仰卧臂屈伸'],
  ['french press', '法式臂屈伸'],
  ['leg raise', '举腿'],
  ['knee raise', '屈膝抬腿'],
  ['side bend', '侧屈腹'],
  ['side plank', '侧平板支撑'],
  ['russian twist', '俄罗斯转体'],
  ['wood chop', '伐木转体'],
  ['woodchop', '伐木转体'],
  ['bicycle crunch', '自行车卷腹'],
  ['reverse crunch', '反向卷腹'],
  ['pull-up', '引体向上'],
  ['pull up', '引体向上'],
  ['chin-up', '反握引体向上'],
  ['chin up', '反握引体向上'],
  ['push-up', '俯卧撑'],
  ['push up', '俯卧撑'],
  ['muscle-up', '双力臂'],
  ['muscle up', '双力臂'],
  ['sit-up', '仰卧起坐'],
  ['sit up', '仰卧起坐'],
  ['step-up', '登箱'],
  ['step up', '登箱'],
  ['rack pull', '架上拉'],
  ['y-raise', 'Y 字举'],
  ['t-raise', 'T 字举'],
  ['w-raise', 'W 字举'],
  ['y raise', 'Y 字举'],
  ['t raise', 'T 字举'],
  ['rollout', '滚动'],
  ['ab wheel', '健腹轮'],
  ['dead hang', '悬垂放松'],
  ['farmers walk', '农夫行走'],
  ['farmer walk', '农夫行走'],

  // 单词字典
  ['assisted', '辅助'],
  ['weighted', '负重'],
  ['suspended', '悬挂'],
  ['inverted', '反向'],
  ['isometric', '等长静力'],
  ['explosive', '爆发'],
  ['plyometric', '增强式'],
  ['jumping', '跳跃'],
  ['seated', '坐姿'],
  ['standing', '站姿'],
  ['lying', '仰卧'],
  ['prone', '俯卧'],
  ['supine', '仰卧'],
  ['kneeling', '跪姿'],
  ['half-kneeling', '半跪姿'],
  ['incline', '上斜'],
  ['decline', '下斜'],
  ['flat', '平板'],
  ['arched', '弓背'],
  ['archer', '弓箭手'],
  ['around', '环绕'],
  ['barbell', '杠铃'],
  ['dumbbell', '哑铃'],
  ['kettlebell', '壶铃'],
  ['cable', '绳索'],
  ['lever', '器械'],
  ['smith', '史密斯机'],
  ['sled', '雪橇机'],
  ['band', '弹力带'],
  ['banded', '弹力带'],
  ['bodyweight', '自重'],
  ['machine', '器械'],
  ['rope', '绳索'],
  ['wall', '靠墙'],
  ['floor', '地面'],
  ['bench', '凳上'],
  ['ball', '球上'],
  ['wide', '宽距'],
  ['close', '窄距'],
  ['narrow', '窄距'],
  ['reverse', '反向'],
  ['rear', '后束'],
  ['front', '前'],
  ['side', '侧'],
  ['lateral', '侧'],
  ['overhead', '过头'],
  ['diagonal', '对角'],
  ['cross', '交叉'],
  ['crossover', '夹胸'],
  ['double', '双'],
  ['single', '单'],
  ['parallel', '对握'],
  ['high', '高位'],
  ['low', '低位'],
  ['middle', '中位'],
  ['mid', '中'],
  ['upper', '上'],
  ['lower', '下'],
  ['inner', '内'],
  ['outer', '外'],
  ['twisting', '转体'],
  ['rotating', '旋转'],
  ['rotation', '旋转'],
  ['twist', '转体'],
  ['pulldown', '下拉'],
  ['pullover', '直臂上拉'],
  ['pushdown', '下压'],
  ['pushback', '后推'],
  ['kickback', '后踢/臂屈伸'],
  ['pull', '拉'],
  ['push', '推'],
  ['press', '推举'],
  ['row', '划船'],
  ['shrug', '耸肩'],
  ['fly', '飞鸟'],
  ['flye', '飞鸟'],
  ['raise', '抬举'],
  ['curl', '弯举'],
  ['extension', '伸展'],
  ['flexion', '屈曲'],
  ['squat', '深蹲'],
  ['deadlift', '硬拉'],
  ['lunge', '箭步蹲'],
  ['thrust', '顶髋'],
  ['bridge', '桥'],
  ['dip', '臂屈伸'],
  ['crunch', '卷腹'],
  ['plank', '平板支撑'],
  ['abduction', '外展'],
  ['adduction', '内收'],
  ['stretch', '拉伸'],
  ['hold', '静力保持'],
  ['walk', '行走'],
  ['swing', '摇摆'],
  ['clean', '高翻'],
  ['snatch', '抓举'],
  ['jerk', '挺举'],
  ['carry', '负重行走'],
  ['march', '踏步'],
  ['kick', '踢'],
  ['kicks', '踢腿'],
  ['hop', '单脚跳'],
  ['jump', '跳'],
  ['slam', '砸'],
  ['throw', '抛'],
  ['circle', '绕环'],
  ['circles', '绕环'],
  ['chest', '胸'],
  ['pec', '胸'],
  ['back', '背'],
  ['lat', '背阔'],
  ['lats', '背阔'],
  ['trap', '斜方'],
  ['traps', '斜方'],
  ['shoulder', '肩'],
  ['shoulders', '肩'],
  ['delt', '三角肌'],
  ['delts', '三角肌'],
  ['neck', '颈部'],
  ['arm', '臂'],
  ['arms', '臂'],
  ['bicep', '二头'],
  ['biceps', '二头'],
  ['tricep', '三头'],
  ['triceps', '三头'],
  ['forearm', '前臂'],
  ['forearms', '前臂'],
  ['wrist', '手腕'],
  ['grip', '握力'],
  ['abs', '腹肌'],
  ['ab', '腹肌'],
  ['core', '核心'],
  ['oblique', '腹斜肌'],
  ['obliques', '腹斜肌'],
  ['waist', '腰腹'],
  ['hip', '髋'],
  ['hips', '髋'],
  ['glute', '臀'],
  ['glutes', '臀'],
  ['leg', '腿'],
  ['legs', '腿'],
  ['thigh', '大腿'],
  ['quad', '股四头'],
  ['hamstring', '腘绳肌'],
  ['calf', '小腿'],
  ['calves', '小腿'],
  ['ankle', '踝关节'],
  ['knee', '膝'],
  ['elbow', '肘'],
  ['scapula', '肩胛'],
  ['scapular', '肩胛'],
  ['spine', '脊柱'],
  ['torso', '躯干'],
  ['rotator', '肩袖'],
  ['cuff', '肩袖'],
  ['hyperextension', '挺身'],
  ['burpee', '波比跳'],
  ['climber', '登山跑'],
  ['flutter', '交替打腿'],
  ['scissors', '剪刀腿'],
  ['jackknife', '折刀卷腹'],
  ['superman', '超人式'],
  ['windmill', '风车'],
  ['turkish', '土耳其'],
  ['get-up', '起立'],
  ['pistol', '手枪蹲'],
  ['diamond', '钻石'],
  ['clap', '击掌'],
  ['negative', '离心'],
  ['pause', '停顿'],
  ['pulse', '脉冲'],
  ['drop', '递减'],
  ['power', '力量'],
  ['deep', '深'],
  ['full', '全'],
  ['half', '半'],
  ['short', '短'],
  ['long', '长'],
  ['bent', '屈'],
  ['straight', '直'],
  ['vertical', '垂直'],
  ['horizontal', '水平'],
  ['behind', '后'],
  ['across', '横跨'],
  ['over', '俯'],
  ['under', '下'],
  ['up', '向上'],
  ['down', '向下']
];

const STOP_WORDS = new Set([
  'on',
  'with',
  'of',
  'the',
  'to',
  'and',
  'at',
  'in',
  'for',
  'a',
  'an',
  'male',
  'female',
  'pov',
  'version',
  'v'
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORTED_PHRASES = [...FITNESS_PHRASES_ZH].sort((a, b) => b[0].length - a[0].length);
const PHRASE_REGEXES: Array<[RegExp, string]> = SORTED_PHRASES.map(([en, zh]) => [
  new RegExp(`(^|[^a-zA-Z0-9])${escapeRegex(en)}(?=$|[^a-zA-Z0-9])`, 'gi'),
  `$1${zh}`
]);

/**
 * 将英文动作名离线翻译为自然易懂的中文名
 */
export function translateExerciseNameToZh(rawName: string): string {
  const original = rawName.trim();
  if (!original) return '';
  if (/[\u4e00-\u9fa5]/.test(original)) return original;

  const normalized = original
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*\((male|female|side pov)\)\s*/gi, '')
    .trim();

  if (EXACT_EXERCISE_ZH[normalized]) {
    return EXACT_EXERCISE_ZH[normalized];
  }

  const looseKey = normalized.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  if (EXACT_EXERCISE_ZH[looseKey]) {
    return EXACT_EXERCISE_ZH[looseKey];
  }

  let suffixZh = '';
  const mainPart = normalized.replace(/\(([^)]+)\)/g, (_m, inner: string) => {
    const cleaned = inner.trim();
    if (!cleaned || cleaned === 'male' || cleaned === 'female' || cleaned === 'side pov') {
      return '';
    }
    const innerZh = translatePhraseSegment(cleaned);
    if (innerZh) {
      suffixZh += `（${innerZh}）`;
    }
    return '';
  });

  const translatedMain = translatePhraseSegment(mainPart.trim());
  const result = `${translatedMain}${suffixZh}`.replace(/（（/g, '（').replace(/））/g, '）').trim();
  return result || original;
}

function translatePhraseSegment(segment: string): string {
  let out = ` ${segment} `;
  for (const [re, replacement] of PHRASE_REGEXES) {
    out = out.replace(re, replacement);
  }
  const tokens = out
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((tok) => tok && !STOP_WORDS.has(tok.toLowerCase()));

  const deduped: string[] = [];
  for (const tok of tokens) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev === tok) continue;
    deduped.push(tok);
  }

  let joined = '';
  for (let i = 0; i < deduped.length; i++) {
    const cur = deduped[i];
    if (i === 0) {
      joined = cur;
      continue;
    }
    const prev = deduped[i - 1];
    const prevIsCjk = /[\u4e00-\u9fa5）]$/.test(prev);
    const curIsCjk = /^[\u4e00-\u9fa5（]/.test(cur);
    joined += prevIsCjk && curIsCjk ? cur : ` ${cur}`;
  }
  return joined.replace(/器械器械/g, '器械').replace(/上斜上斜/g, '上斜').trim();
}

/**
 * 结合动作英文名、原始 body_part、target 与 secondary_muscles，
 * 推导出精细化的主练/协同解剖肌群（区分三角肌前/中/后束、上/中下斜方肌、上/中/下胸等）
 */
export function inferRefinedMusclesFromExercise(
  englishName: string,
  bodyPart: string,
  target: string,
  secondaryRaw: string[]
): {
  muscleGroup: ConcreteMuscleGroup;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
} {
  const n = (englishName || '').toLowerCase();
  const bp = (bodyPart || '').toLowerCase();
  const tg = (target || '').toLowerCase();
  const secList = (secondaryRaw || []).map((s) => s.toLowerCase());

  const primary = new Set<MuscleId>();
  const secondary = new Set<MuscleId>();

  const isOverheadPress =
    /overhead press|military press|shoulder press|arnold press|push press|handstand push|pike push|bradford|neck press/.test(
      n
    );
  const isPullRow =
    /row|face pull|pull apart|reverse fly|rear lateral|rear delt|seal row|pulldown|pull-up|pull up|chin-up|chin up/.test(
      n
    );
  const isShrug = /shrug|farmer/.test(n);
  const isScapTrap =
    /y-raise|y raise|t-raise|t raise|w-raise|face pull|band pull apart|scapular|incline shrug|kelso|prone y|prone t|reverse fly/.test(
      n
    );

  // 1) 目标肌群精细推导
  if (tg.includes('pectoral') || tg.includes('chest') || tg.includes('serratus')) {
    if (/incline|low to high|low-to-high|clavicular|reverse grip bench/.test(n)) {
      primary.add('upper_chest');
      secondary.add('chest');
    } else if (/decline|high to low|high-to-low|chest dip/.test(n)) {
      primary.add('lower_chest');
      secondary.add('chest');
    } else {
      primary.add('chest');
      if (/bench press|push-up|push up|chest press/.test(n)) {
        secondary.add('upper_chest');
      }
    }
  } else if (tg.includes('trap') || tg.includes('levator')) {
    if (isScapTrap) {
      primary.add('mid_lower_traps');
      if (isShrug || /upright/.test(n)) primary.add('upper_traps');
    } else {
      primary.add('upper_traps');
      if (/row|incline/.test(n)) secondary.add('mid_lower_traps');
    }
  } else if (tg.includes('delt') || tg.includes('shoulder')) {
    if (/external rotation|internal rotation|rotator|cuban|l-raise/.test(n)) {
      primary.add('rotator_cuff');
      if (/cuban/.test(n)) secondary.add('rear_delts');
    } else if (
      /rear delt|rear lateral|reverse fly|face pull|posterior|bent over lateral|bent-over lateral/.test(
        n
      )
    ) {
      primary.add('rear_delts');
      if (/face pull/.test(n)) {
        primary.add('mid_lower_traps');
        secondary.add('rotator_cuff');
      }
    } else if (
      /lateral raise|side raise|egyptian|upright row|y-raise|y raise|side lateral/.test(n)
    ) {
      primary.add('side_delts');
      if (/upright row/.test(n)) secondary.add('upper_traps');
    } else if (/front raise/.test(n)) {
      primary.add('front_delts');
    } else if (isOverheadPress) {
      primary.add('front_delts');
      secondary.add('side_delts');
      secondary.add('triceps');
      secondary.add('upper_traps');
    } else {
      primary.add('front_delts');
      primary.add('side_delts');
    }
  } else if (tg.includes('lat')) {
    primary.add('lats');
    if (/wide|high row|rear/.test(n)) secondary.add('upper_back');
    if (/pulldown|pull-up|pull up|chin-up|chin up|row/.test(n)) secondary.add('mid_lower_traps');
  } else if (tg.includes('upper back') || tg.includes('rhomboid') || tg === 'back') {
    if (isShrug) {
      primary.add('upper_traps');
    } else if (/face pull|y-raise|y raise|t-raise|t raise|pull apart/.test(n)) {
      primary.add('mid_lower_traps');
      primary.add('rear_delts');
    } else if (/extension|hyperextension|good morning|superman/.test(n)) {
      primary.add('lower_back');
    } else {
      primary.add('upper_back');
      if (/chest supported|incline row|seal row|wide|reverse fly/.test(n)) {
        primary.add('mid_lower_traps');
      }
      if (/row|pulldown|pull/.test(n)) {
        secondary.add('lats');
      }
    }
  } else if (tg.includes('spine') || tg.includes('lower back') || tg.includes('erector')) {
    primary.add('lower_back');
  } else if (tg.includes('abductor')) {
    primary.add('abductors');
    secondary.add('glutes');
  } else if (tg.includes('adductor')) {
    primary.add('adductors');
  } else if (tg.includes('glute')) {
    if (/abduction|clamshell|fire hydrant|side lying leg raise|monster walk|hip hike/.test(n)) {
      primary.add('abductors');
      secondary.add('glutes');
    } else {
      primary.add('glutes');
    }
  } else if (tg.includes('quad')) {
    primary.add('quads');
    if (/squat|lunge|leg press|step/.test(n)) secondary.add('glutes');
  } else if (tg.includes('hamstring')) {
    primary.add('hamstrings');
    if (/deadlift|rdl|romanian|good morning/.test(n)) secondary.add('glutes');
  } else if (tg.includes('calve') || tg.includes('calf') || tg.includes('soleus')) {
    primary.add('calves');
  } else if (tg.includes('bicep') || tg.includes('brachialis')) {
    if (/hammer|reverse curl|zottman|pinwheel|cross body curl|brachialis/.test(n)) {
      primary.add('brachialis');
      secondary.add('biceps');
      secondary.add('forearms');
    } else {
      primary.add('biceps');
    }
  } else if (tg.includes('tricep')) {
    primary.add('triceps');
  } else if (tg.includes('forearm') || tg.includes('wrist')) {
    primary.add('forearms');
    if (/reverse curl|hammer/.test(n)) secondary.add('brachialis');
  } else if (tg.includes('oblique')) {
    primary.add('obliques');
  } else if (tg.includes('ab') || tg.includes('core') || tg.includes('waist')) {
    if (
      /oblique|side bend|side plank|russian twist|wood chop|woodchop|bicycle|air bike|windshield|heel touch|pallof/.test(
        n
      )
    ) {
      primary.add('obliques');
      secondary.add('abs');
    } else if (
      /leg raise|knee raise|reverse crunch|flutter|scissor|v-up|dragon flag|hip raise|pulse up|jackknife|mountain climber|lower ab/.test(
        n
      )
    ) {
      primary.add('lower_abs');
      secondary.add('abs');
    } else {
      primary.add('abs');
    }
  }

  // 2) 协同/辅助肌群精细推导
  for (const s of secList) {
    if (s.includes('pectoral') || s.includes('chest')) {
      secondary.add(/incline/.test(n) ? 'upper_chest' : /decline/.test(n) ? 'lower_chest' : 'chest');
    } else if (s.includes('trap') || s.includes('levator')) {
      if (isScapTrap) secondary.add('mid_lower_traps');
      if (isShrug || isOverheadPress || /deadlift|upright/.test(n)) secondary.add('upper_traps');
      if (!isScapTrap && !isShrug && !isOverheadPress && !/deadlift|upright/.test(n)) {
        secondary.add('mid_lower_traps');
      }
    } else if (s.includes('rear delt')) {
      secondary.add('rear_delts');
    } else if (s.includes('delt') || s.includes('shoulder')) {
      if (isPullRow) {
        secondary.add('rear_delts');
      } else if (isOverheadPress || /lateral raise|upright/.test(n)) {
        secondary.add('front_delts');
        secondary.add('side_delts');
      } else {
        secondary.add('front_delts');
      }
    } else if (s.includes('lat')) {
      secondary.add('lats');
    } else if (s.includes('upper back') || s.includes('rhomboid')) {
      secondary.add('upper_back');
    } else if (s.includes('lower back') || s.includes('spine') || s.includes('erector')) {
      secondary.add('lower_back');
    } else if (s.includes('abductor')) {
      secondary.add('abductors');
    } else if (s.includes('adductor')) {
      secondary.add('adductors');
    } else if (s.includes('glute')) {
      secondary.add('glutes');
    } else if (s.includes('quad')) {
      secondary.add('quads');
    } else if (s.includes('hamstring')) {
      secondary.add('hamstrings');
    } else if (s.includes('calve') || s.includes('calf') || s.includes('soleus')) {
      secondary.add('calves');
    } else if (s.includes('brachialis')) {
      secondary.add('brachialis');
    } else if (s.includes('bicep')) {
      secondary.add(/hammer|reverse curl|zottman/.test(n) ? 'brachialis' : 'biceps');
    } else if (s.includes('tricep')) {
      secondary.add('triceps');
    } else if (s.includes('forearm') || s.includes('wrist')) {
      secondary.add('forearms');
    } else if (s.includes('oblique')) {
      secondary.add('obliques');
    } else if (s.includes('ab') || s.includes('core') || s.includes('waist')) {
      secondary.add(/leg raise|knee raise/.test(n) ? 'lower_abs' : 'abs');
    }
  }

  if (/face pull/.test(n)) {
    primary.add('rear_delts');
    secondary.add('rotator_cuff');
    secondary.add('mid_lower_traps');
  }
  if (/shrug/.test(n) && !/incline|prone|reverse/.test(n)) {
    primary.add('upper_traps');
  }

  for (const p of primary) {
    secondary.delete(p);
  }

  let muscleGroup: ConcreteMuscleGroup = 'CHEST';
  if (bp.includes('chest')) muscleGroup = 'CHEST';
  else if (bp.includes('back') || tg.includes('trap') || tg.includes('lat')) muscleGroup = 'BACK';
  else if (bp.includes('shoulder') || bp.includes('neck') || tg.includes('delt')) {
    muscleGroup = 'SHOULDERS';
  } else if (
    bp.includes('leg') ||
    bp.includes('thigh') ||
    bp.includes('calf') ||
    bp.includes('glute')
  ) {
    muscleGroup = 'LEGS';
  } else if (
    bp.includes('arm') ||
    tg.includes('bicep') ||
    tg.includes('tricep') ||
    tg.includes('forearm')
  ) {
    muscleGroup = 'ARMS';
  } else if (
    bp.includes('waist') ||
    bp.includes('core') ||
    tg.includes('ab') ||
    tg.includes('oblique')
  ) {
    muscleGroup = 'CORE';
  } else if (primary.size > 0) {
    const first = Array.from(primary)[0];
    if (['upper_chest', 'chest', 'lower_chest'].includes(first)) muscleGroup = 'CHEST';
    else if (
      ['upper_traps', 'mid_lower_traps', 'upper_back', 'lats', 'lower_back'].includes(first)
    ) {
      muscleGroup = 'BACK';
    } else if (['front_delts', 'side_delts', 'rear_delts', 'rotator_cuff'].includes(first)) {
      muscleGroup = 'SHOULDERS';
    } else if (
      ['glutes', 'abductors', 'quads', 'hamstrings', 'adductors', 'calves'].includes(first)
    ) {
      muscleGroup = 'LEGS';
    } else if (['biceps', 'brachialis', 'triceps', 'forearms'].includes(first)) {
      muscleGroup = 'ARMS';
    } else muscleGroup = 'CORE';
  }

  if (primary.size === 0) {
    switch (muscleGroup) {
      case 'CHEST':
        primary.add('chest');
        break;
      case 'BACK':
        primary.add('lats');
        primary.add('upper_back');
        break;
      case 'SHOULDERS':
        primary.add('front_delts');
        primary.add('side_delts');
        break;
      case 'LEGS':
        primary.add('quads');
        primary.add('glutes');
        break;
      case 'ARMS':
        primary.add('biceps');
        primary.add('triceps');
        break;
      case 'CORE':
        primary.add('abs');
        break;
    }
  }

  return {
    muscleGroup,
    primaryMuscles: Array.from(primary),
    secondaryMuscles: Array.from(secondary)
  };
}

/**
 * 构建用于中英文多词/别称联合搜索的文本索引
 */
export function buildExerciseSearchBlob(params: {
  name: string;
  nameZh?: string;
  nameEn?: string;
  muscleGroup: ConcreteMuscleGroup;
  equipment: string;
  target?: string;
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
  notes?: string;
}): string {
  const parts: string[] = [
    params.name,
    params.nameZh || '',
    params.nameEn || '',
    MUSCLE_GROUP_LABELS[params.muscleGroup] || '',
    params.equipment,
    getEquipmentZhLabel(params.equipment),
    params.target || '',
    getDatasetTargetZh(params.target),
    params.notes || ''
  ];

  const allMuscles = [...(params.primaryMuscles || []), ...(params.secondaryMuscles || [])];
  for (const m of allMuscles) {
    parts.push(ANATOMY_MUSCLE_LABELS[m] || m);
    parts.push(m.replace(/_/g, ' '));
    if (m === 'front_delts') parts.push('三角肌 前束 肩前');
    if (m === 'side_delts') parts.push('三角肌 中束 肩中 侧束');
    if (m === 'rear_delts') parts.push('三角肌 后束 肩后');
    if (m === 'rotator_cuff') parts.push('肩袖 外旋 内旋');
    if (m === 'upper_traps') parts.push('斜方肌 上斜方 斜方 上束 耸肩');
    if (m === 'mid_lower_traps') parts.push('斜方肌 中斜方 下斜方 中下斜方 菱形');
    if (m === 'upper_back') parts.push('上背 中背 菱形肌 冈下肌');
    if (m === 'lats') parts.push('背阔 背阔肌 翅膀');
    if (m === 'lower_back') parts.push('下背 竖脊肌 腰背');
    if (m === 'upper_chest') parts.push('上胸 锁骨束 胸肌');
    if (m === 'chest') parts.push('中胸 胸大肌 胸肌');
    if (m === 'lower_chest') parts.push('下胸 胸肌');
    if (m === 'biceps') parts.push('二头 肱二头 手臂');
    if (m === 'brachialis') parts.push('肱肌 肱桡肌 锤式 二头');
    if (m === 'triceps') parts.push('三头 肱三头 手臂');
    if (m === 'forearms') parts.push('小臂 前臂 腕屈 握力');
    if (m === 'quads') parts.push('股四 股四头 大腿前侧');
    if (m === 'hamstrings') parts.push('腘绳 腿后侧 后链 股二头');
    if (m === 'glutes') parts.push('臀 臀大肌 翘臀');
    if (m === 'abductors') parts.push('臀中肌 臀小肌 髋外展');
    if (m === 'adductors') parts.push('内收肌 大腿内侧 髋内收');
    if (m === 'calves') parts.push('小腿 腓肠肌 比目鱼肌 提踵');
    if (m === 'abs') parts.push('腹肌 腹直肌 上腹 核心');
    if (m === 'lower_abs') parts.push('下腹 腹直肌 腹肌 核心');
    if (m === 'obliques') parts.push('腹斜肌 人鱼线 侧腹 腹肌 核心');
    if (m === 'shoulders') parts.push('三角肌 肩部');
    if (m === 'traps') parts.push('斜方肌 上斜方 中下斜方');
  }

  return parts.join(' ').toLowerCase();
}

/**
 * 多词联合模糊匹配（支持空格分隔，如「哑铃 三角肌后束」「上斜 胸」「绳索 下拉」）
 */
export function matchesSearchBlob(searchBlob: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => searchBlob.includes(tok));
}
