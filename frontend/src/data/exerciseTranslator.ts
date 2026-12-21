import { ANATOMY_MUSCLE_LABELS, EQUIPMENT_ZH_LABELS, MuscleId } from '../types/workout';

/**
 * 100% 离线健身英中翻译与检索别名引擎
 * 用于为 hasaneyldrm/exercises-dataset 的 1,324 个英文动作名、器械和目标肌群
 * 生成自然流畅的中文译名与多维度中英文检索关键词。
 */

/** 精确整词映射（命中直接返回最地道中文名） */
const EXACT_EXERCISE_ZH: Record<string, string> = {
  'barbell bench press': '杠铃平板卧推',
  'barbell incline bench press': '上斜杠铃卧推',
  'barbell decline bench press': '下斜杠铃卧推',
  'dumbbell bench press': '哑铃平板卧推',
  'dumbbell incline bench press': '上斜哑铃卧推',
  'dumbbell decline bench press': '下斜哑铃卧推',
  'cable standing fly': '龙门架绳索夹胸',
  'cable chest fly': '绳索夹胸',
  'cable crossover': '龙门架绳索夹胸',
  'dumbbell incline row': '上斜凳胸部支撑划船',
  'chest supported dumbbell row': '上斜凳胸部支撑划船',
  'cable seated row': '坐姿绳索划船',
  'seated cable row': '坐姿绳索划船',
  'cable one arm pulldown': '单臂高位下拉',
  'one arm lat pulldown': '单臂高位下拉',
  'pull-up': '引体向上',
  'pull up': '引体向上',
  'chin-up': '反手引体向上',
  'chin up': '反手引体向上',
  'assisted pull-up': '辅助引体向上',
  'assisted standing pull-up': '辅助站姿引体向上',
  'assisted standing chin-up': '辅助站姿反手引体向上',
  'assisted parallel close grip pull-up': '辅助对握窄距引体向上',
  'archer pull up': '弓箭手引体向上',
  'alternate lateral pulldown': '交替高位下拉',
  'barbell standing overhead press': '站姿杠铃推举',
  'barbell overhead press': '杠铃过头推举',
  'barbell military press': '杠铃军式推举',
  'dumbbell lateral raise': '哑铃侧平举',
  'dumbbell front raise': '哑铃前平举',
  'dumbbell rear delt raise': '哑铃俯身三角肌后束平举',
  'cable face pull': '绳索面拉',
  'face pull': '绳索面拉',
  'barbell full squat': '杠铃全蹲（深蹲）',
  'barbell squat': '杠铃深蹲',
  'barbell deadlift': '杠铃传统硬拉',
  'barbell romanian deadlift': '罗马尼亚硬拉 (RDL)',
  'barbell sumo deadlift': '杠铃相扑硬拉',
  'barbell good morning': '杠铃早安式体前屈',
  'barbell hip thrust': '杠铃臀推',
  'lever leg extension': '固定器械坐姿腿屈伸',
  'leg extension': '坐姿腿屈伸',
  'barbell curl': '杠铃弯举',
  'dumbbell hammer curl': '哑铃锤式弯举',
  'dumbbell bicep curl': '哑铃二头弯举',
  'cable pushdown': '绳索下压',
  'cable triceps pushdown': '绳索三头下压',
  'hanging leg raise': '悬垂举腿',
  'barbell shrug': '杠铃耸肩',
  'dumbbell shrug': '哑铃耸肩',
  'push-up': '俯卧撑',
  'push up': '俯卧撑',
  'dip': '双杠臂屈伸',
  'chest dip': '双杠撑体（偏胸）',
  'triceps dip': '双杠三头臂屈伸',
  'plank': '平板支撑',
  'side plank': '侧平板支撑',
  'russian twist': '俄罗斯转体',
  'dead bug': '死虫式',
  'bird dog': '鸟狗式',
  'farmer walk': '农夫行走',
  'farmers walk': '农夫行走',
  'glute bridge': '臀桥',
  'bulgarian split squat': '保加利亚分腿蹲'
};

/** 器械前缀字典（越长越优先） */
const EQUIPMENT_TOKENS: Array<[string, string]> = [
  ['resistance band', '弹力带'],
  ['medicine ball', '药球'],
  ['stability ball', '瑞士球'],
  ['exercise ball', '瑞士球'],
  ['swiss ball', '瑞士球'],
  ['bosu ball', '波速球'],
  ['ez barbell', 'EZ曲杆'],
  ['ez-bar', 'EZ曲杆'],
  ['olympic barbell', '奥杆'],
  ['trap bar', '六角杠'],
  ['hex bar', '六角杠'],
  ['smith machine', '史密斯机'],
  ['sled machine', '倒蹬机'],
  ['cable machine', '绳索'],
  ['foam roller', '泡沫轴'],
  ['wheel roller', '健腹轮'],
  ['ab wheel', '健腹轮'],
  ['jump rope', '跳绳'],
  ['pull-up bar', '单杠'],
  ['suspension', 'TRX悬挂'],
  ['body weight', '自重'],
  ['bodyweight', '自重'],
  ['kettlebell', '壶铃'],
  ['dumbbell', '哑铃'],
  ['barbell', '杠铃'],
  ['leverage', '固定器械'],
  ['lever', '固定器械'],
  ['machine', '器械'],
  ['weighted', '负重'],
  ['assisted', '辅助'],
  ['smith', '史密斯'],
  ['cable', '绳索'],
  ['band', '弹力带'],
  ['sled', '雪橇/倒蹬'],
  ['trx', 'TRX'],
  ['rope', '绳索把'],
  ['plate', '杠铃片'],
  ['landmine', '地雷管']
];

/** 姿势 / 握法 / 角度 / 变式修饰词（按顺序替换并置于动作核心前） */
const MODIFIER_TOKENS: Array<[string, string]> = [
  ['chest supported', '胸托'],
  ['parallel close grip', '对握窄距'],
  ['neutral close grip', '对握窄距'],
  ['reverse grip', '反握'],
  ['underhand grip', '反握'],
  ['overhand grip', '正握'],
  ['neutral grip', '对握'],
  ['parallel grip', '对握'],
  ['close grip', '窄距'],
  ['narrow grip', '窄距'],
  ['wide grip', '宽距'],
  ['medium grip', '中距'],
  ['mixed grip', '正反握'],
  ['hook grip', '锁握'],
  ['single arm', '单臂'],
  ['one arm', '单臂'],
  ['single leg', '单腿'],
  ['one leg', '单腿'],
  ['two arm', '双臂'],
  ['alternating', '交替'],
  ['alternate', '交替'],
  ['unilateral', '单侧'],
  ['half kneeling', '半跪姿'],
  ['tall kneeling', '跪姿'],
  ['kneeling', '跪姿'],
  ['bent over', '俯身'],
  ['bent-over', '俯身'],
  ['side lying', '侧卧'],
  ['side-lying', '侧卧'],
  ['standing', '站姿'],
  ['seated', '坐姿'],
  ['supine', '仰卧'],
  ['lying', '仰卧'],
  ['prone', '俯卧'],
  ['hanging', '悬垂'],
  ['inverted', '倒挂/反向'],
  ['incline', '上斜'],
  ['decline', '下斜'],
  ['flat', '平板'],
  ['upright', '直立'],
  ['seated on ball', '瑞士球坐姿'],
  ['behind the neck', '颈后'],
  ['behind neck', '颈后'],
  ['behind back', '背后'],
  ['behind the back', '背后'],
  ['overhead', '过头'],
  ['cross body', '交叉'],
  ['cross-body', '交叉'],
  ['low pulley', '低位'],
  ['high pulley', '高位'],
  ['low to high', '低到高'],
  ['high to low', '高到低'],
  ['stiff legged', '直腿'],
  ['stiff-legged', '直腿'],
  ['stiff leg', '直腿'],
  ['straight leg', '直腿'],
  ['straight arm', '直臂'],
  ['straight-arm', '直臂'],
  ['bent knee', '屈膝'],
  ['bent arm', '屈臂'],
  ['roman chair', '罗马椅'],
  ['preacher', '牧师凳'],
  ['concentration', '集中'],
  ['scott', '牧师凳'],
  ['bulgarian', '保加利亚'],
  ['romanian', '罗马尼亚'],
  ['sumo', '相扑'],
  ['jefferson', '杰斐逊'],
  ['zercher', '泽奇'],
  ['hack', '哈克'],
  ['goblet', '高脚杯'],
  ['arnold', '阿诺德'],
  ['bradford', '布拉德福德'],
  ['zottman', '佐特曼'],
  ['spider', '蜘蛛'],
  ['drag', '拖曳'],
  ['incline bench', '上斜凳'],
  ['archer', '弓箭手'],
  ['diamond', '钻石'],
  ['pike', '折刀'],
  ['pseudo planche', '伪俄挺'],
  ['commando', '侧握交替'],
  ['plyometric', '增强式'],
  ['explosive', '爆发'],
  ['isometric', '等长'],
  ['eccentric', '离心'],
  ['deficit', '垫高'],
  ['elevated', '抬高'],
  ['decline', '下斜'],
  ['diagonal', '斜向'],
  ['twisting', '转体'],
  ['rotational', '旋转'],
  ['rotation', '旋转'],
  ['external', '外旋'],
  ['internal', '内旋'],
  ['reverse', '反向'],
  ['rear', '后侧'],
  ['front', '前置'],
  ['lateral', '侧向'],
  ['side', '侧'],
  ['upper', '上'],
  ['lower', '下'],
  ['inner', '内侧'],
  ['outer', '外侧'],
  ['deep', '深'],
  ['full', '全程'],
  ['half', '半程'],
  ['partial', '半程'],
  ['narrow', '窄距'],
  ['wide', '宽距'],
  ['parallel', '对握'],
  ['close', '窄距'],
  ['paused', '停顿'],
  ['pause', '停顿'],
  ['split', '分腿'],
  ['walking', '行走'],
  ['stepping', '踏步'],
  ['curtsy', '屈膝礼'],
  ['lateral', '侧向'],
  ['cross', '交叉'],
  ['wall', '靠墙'],
  ['floor', '地面'],
  ['bench', '卧推凳'],
  ['chair', '椅子'],
  ['box', '跳箱'],
  ['vertical', '垂直'],
  ['horizontal', '水平'],
  ['circular', '画圆'],
  ['short', '短程'],
  ['long', '长程'],
  ['double', '双'],
  ['both', '双'],
  ['left', '左'],
  ['right', '右'],
  ['supported', '支撑'],
  ['t-bar', 'T杆'],
  ['t bar', 'T杆'],
  ['v-bar', 'V把'],
  ['v bar', 'V把'],
  ['v-up', 'V字起'],
  ['v up', 'V字起'],
  ['y-raise', 'Y字上举'],
  ['t-raise', 'T字平举'],
  ['w-raise', 'W字外旋'],
  ['cuban', '古巴'],
  ['meadows', '梅多斯'],
  ['pendlay', '彭德莱'],
  ['kroc', '克罗克'],
  ['tate', '泰特'],
  ['jm', 'JM'],
  ['seal', '海豹'],
  ['gorilla', '大猩猩'],
  ['renegade', '叛徒'],
  ['strict', '严格'],
  ['palms down', '掌心朝下'],
  ['palms up', '掌心朝上'],
  ['palms in', '掌心相对'],
  ['underhand', '反握'],
  ['overhand', '正握'],
  ['pronated', '正握'],
  ['supinated', '反握']
];

/** 核心复合动作名（最长优先匹配，确保专业术语翻译准确） */
const CORE_ACTION_TOKENS: Array<[string, string]> = [
  ['lateral pulldown', '高位下拉'],
  ['lat pulldown', '高位下拉'],
  ['high pulldown', '高位下拉'],
  ['wide pulldown', '宽距高位下拉'],
  ['front pulldown', '颈前高位下拉'],
  ['behind neck pulldown', '颈后高位下拉'],
  ['pull down', '下拉'],
  ['pulldown', '下拉'],
  ['incline bench press', '上斜卧推'],
  ['decline bench press', '下斜卧推'],
  ['bench press', '卧推'],
  ['chest press', '推胸'],
  ['floor press', '地板卧推'],
  ['shoulder press', '肩推'],
  ['overhead press', '过头推举'],
  ['military press', '军式推举'],
  ['push press', '借力推举'],
  ['leg press', '腿举/倒蹬'],
  ['french press', '法式臂屈伸'],
  ['skull crusher', '仰卧臂屈伸（碎颅者）'],
  ['skullcrusher', '仰卧臂屈伸（碎颅者）'],
  ['face pull', '面拉'],
  ['pull apart', '水平拉背（拉弹力带）'],
  ['pullover', '直臂上拉'],
  ['pull over', '直臂上拉'],
  ['pull-up', '引体向上'],
  ['pull up', '引体向上'],
  ['pullup', '引体向上'],
  ['chin-up', '反手引体向上'],
  ['chin up', '反手引体向上'],
  ['chinup', '反手引体向上'],
  ['muscle-up', '双力臂'],
  ['muscle up', '双力臂'],
  ['push-up', '俯卧撑'],
  ['push up', '俯卧撑'],
  ['pushup', '俯卧撑'],
  ['rear delt row', '三角肌后束划船'],
  ['rear delt fly', '三角肌后束飞鸟'],
  ['rear delt raise', '三角肌后束平举'],
  ['rear delt', '三角肌后束'],
  ['lateral raise', '侧平举'],
  ['side raise', '侧平举'],
  ['front raise', '前平举'],
  ['upright row', '直立划船'],
  ['seated row', '坐姿划船'],
  ['low row', '低位划船'],
  ['high row', '高位划船'],
  ['pendlay row', '彭德莱划船'],
  ['inverted row', '反向划船'],
  ['cable crossover', '绳索夹胸'],
  ['crossover', '交叉夹胸'],
  ['chest fly', '夹胸/飞鸟'],
  ['pec deck', '蝴蝶机夹胸'],
  ['reverse fly', '反向飞鸟'],
  ['triceps pushdown', '肱三头肌下压'],
  ['tricep pushdown', '肱三头肌下压'],
  ['pushdown', '下压'],
  ['push down', '下压'],
  ['triceps extension', '肱三头肌伸展'],
  ['tricep extension', '肱三头肌伸展'],
  ['kickback', '后踢/俯身臂屈伸'],
  ['kick back', '后踢/俯身臂屈伸'],
  ['hammer curl', '锤式弯举'],
  ['preacher curl', '牧师凳弯举'],
  ['concentration curl', '集中弯举'],
  ['spider curl', '蜘蛛弯举'],
  ['wrist curl', '腕弯举'],
  ['biceps curl', '肱二头肌弯举'],
  ['bicep curl', '肱二头肌弯举'],
  ['leg curl', '腿弯举'],
  ['hamstring curl', '腿弯举'],
  ['nordic curl', '北欧腿弯举'],
  ['leg extension', '腿屈伸'],
  ['hip thrust', '臀推'],
  ['hip extension', '伸髋'],
  ['hip abduction', '髋外展'],
  ['hip adduction', '髋内收'],
  ['hip flexion', '屈髋'],
  ['hip raise', '提髋'],
  ['hip circle', '绕髋'],
  ['glute bridge', '臀桥'],
  ['glute kickback', '臀部后踢'],
  ['good morning', '早安式体前屈'],
  ['back extension', '背屈伸（山羊挺身）'],
  ['hyperextension', '背屈伸（山羊挺身）'],
  ['superman', '超人式'],
  ['romanian deadlift', '罗马尼亚硬拉'],
  ['sumo deadlift', '相扑硬拉'],
  ['deadlift', '硬拉'],
  ['split squat', '分腿蹲'],
  ['goblet squat', '高脚杯深蹲'],
  ['front squat', '前蹲'],
  ['back squat', '后蹲'],
  ['hack squat', '哈克深蹲'],
  ['sissy squat', '西西深蹲'],
  ['jump squat', '深蹲跳'],
  ['squat', '深蹲'],
  ['step-up', '登阶'],
  ['step up', '登阶'],
  ['step-down', '下台阶'],
  ['step down', '下台阶'],
  ['lunge', '箭步蹲'],
  ['calf raise', '提踵'],
  ['leg raise', '举腿'],
  ['knee raise', '抬膝'],
  ['knee tuck', '屈膝收腹'],
  ['toe touch', '触脚尖卷腹'],
  ['russian twist', '俄罗斯转体'],
  ['woodchopper', '伐木式'],
  ['wood chop', '伐木式'],
  ['side bend', '体侧屈'],
  ['sit-up', '仰卧起坐'],
  ['sit up', '仰卧起坐'],
  ['crunch', '卷腹'],
  ['hollow hold', '空心撑'],
  ['side plank', '侧平板支撑'],
  ['plank', '平板支撑'],
  ['ab rollout', '健腹轮前滚'],
  ['rollout', '前滚'],
  ['mountain climber', '登山跑'],
  ['burpee', '波比跳'],
  ['jumping jack', '开合跳'],
  ['high knee', '高抬腿'],
  ['flutter kick', '剪刀打腿'],
  ['scissor kick', '剪刀腿'],
  ['bicycle', '空中自行车'],
  ['dead bug', '死虫式'],
  ['bird dog', '鸟狗式'],
  ['pallof press', '帕洛夫抗旋转推'],
  ['landmine press', '地雷管推举'],
  ['shrug', '耸肩'],
  ['dip', '双杠臂屈伸'],
  ['row', '划船'],
  ['fly', '飞鸟/夹胸'],
  ['flye', '飞鸟/夹胸'],
  ['raise', '上举/平举'],
  ['press', '推举'],
  ['curl', '弯举'],
  ['pull', '拉'],
  ['push', '推'],
  ['extension', '伸展'],
  ['flexion', '屈曲'],
  ['abduction', '外展'],
  ['adduction', '内收'],
  ['external rotation', '肩外旋'],
  ['internal rotation', '肩内旋'],
  ['stretch', '拉伸'],
  ['mobility', '灵活性训练'],
  ['bridge', '桥式'],
  ['twist', '转体'],
  ['swing', '摇摆'],
  ['clean', '高翻'],
  ['snatch', '抓举'],
  ['jerk', '挺举'],
  ['thruster', '火箭推'],
  ['walk', '行走'],
  ['march', '踏步'],
  ['hop', '跳'],
  ['jump', '跳跃'],
  ['kick', '踢'],
  ['hold', '静力保持'],
  ['squeeze', '夹紧挤压'],
  ['circle', '绕环'],
  ['roll', '滚动'],
  ['windmill', '风车'],
  ['get up', '起身'],
  ['crawl', '爬行'],
  ['clam', '蚌式'],
  ['clamshell', '蚌式开合'],
  ['fire hydrant', '消防栓式（髋外展）'],
  ['donkey kick', '驴踢'],
  ['neck', '颈部'],
  ['wrist', '手腕'],
  ['grip', '握力'],
  ['scapular', '肩胛'],
  ['scapula', '肩胛'],
  ['serratus', '前锯肌'],
  ['forearm', '前臂'],
  ['biceps', '肱二头肌'],
  ['triceps', '肱三头肌'],
  ['chest', '胸部'],
  ['shoulder', '肩部'],
  ['back', '背部'],
  ['glute', '臀肌'],
  ['quad', '股四头肌'],
  ['hamstring', '腘绳肌'],
  ['calf', '小腿'],
  ['abs', '腹肌'],
  ['core', '核心'],
  ['oblique', '腹斜肌'],
  ['arm', '手臂'],
  ['leg', '腿部'],
  ['hip', '髋部'],
  ['ankle', '脚踝'],
  ['lat', '背阔肌'],
  ['trap', '斜方肌'],
  ['delt', '三角肌'],
  ['pec', '胸肌']
];

const PARENTHETICAL_ZH: Array<[string, string]> = [
  ['with rope', '绳索把'],
  ['rope attachment', '绳索把'],
  ['with v-bar', 'V把'],
  ['with straight bar', '直杆'],
  ['with ez bar', 'EZ曲杆'],
  ['with plate', '配重片'],
  ['with bench', '训练凳'],
  ['with band', '弹力带'],
  ['on bench', '凳上'],
  ['on ball', '瑞士球上'],
  ['on floor', '地面'],
  ['on knees', '跪姿'],
  ['palms down', '掌心朝下'],
  ['palms up', '掌心朝上'],
  ['palms in', '掌心相对'],
  ['side view', ''],
  ['male', ''],
  ['female', ''],
  ['v. 2', '变式2'],
  ['v.2', '变式2'],
  ['v 2', '变式2'],
  ['version 2', '变式2']
];

/** 英文 raw target / body_part / secondary_muscles -> 中文 */
export const RAW_MUSCLE_ZH_MAP: Array<[string, string]> = [
  ['serratus anterior', '前锯肌'],
  ['levator scapulae', '肩胛提肌/上斜方'],
  ['pectoralis major', '胸大肌'],
  ['upper chest', '上胸'],
  ['lower chest', '下胸'],
  ['anterior deltoid', '三角肌前束'],
  ['lateral deltoid', '三角肌中束'],
  ['posterior deltoid', '三角肌后束'],
  ['rear delts', '三角肌后束'],
  ['rear delt', '三角肌后束'],
  ['rotator cuff', '肩袖肌群'],
  ['upper traps', '上斜方肌'],
  ['lower traps', '下斜方肌'],
  ['middle traps', '中斜方肌'],
  ['trapezius', '斜方肌'],
  ['traps', '斜方肌'],
  ['rhomboids', '菱形肌'],
  ['rhomboid', '菱形肌'],
  ['upper back', '中上背/菱形肌'],
  ['lower back', '下背/竖脊肌'],
  ['erector spinae', '竖脊肌'],
  ['spine', '竖脊肌/下背'],
  ['latissimus dorsi', '背阔肌'],
  ['lats', '背阔肌'],
  ['brachialis', '肱肌'],
  ['biceps', '肱二头肌'],
  ['triceps', '肱三头肌'],
  ['forearms', '前臂肌群'],
  ['wrist flexors', '前臂屈肌'],
  ['wrist extensors', '前臂伸肌'],
  ['obliques', '腹斜肌'],
  ['rectus abdominis', '腹直肌'],
  ['abs', '腹直肌'],
  ['core', '核心'],
  ['waist', '核心腰腹'],
  ['gluteus medius', '臀中肌'],
  ['gluteus minimus', '臀小肌'],
  ['gluteus maximus', '臀大肌'],
  ['glutes', '臀大肌'],
  ['abductors', '臀中/小肌（外展）'],
  ['adductors', '大腿内收肌'],
  ['hip flexors', '髂腰肌/屈髋'],
  ['quadriceps', '股四头肌'],
  ['quads', '股四头肌'],
  ['hamstrings', '腘绳肌'],
  ['calves', '小腿肌群'],
  ['soleus', '比目鱼肌'],
  ['gastrocnemius', '腓肠肌'],
  ['pectorals', '胸大肌'],
  ['chest', '胸部'],
  ['delts', '三角肌'],
  ['deltoids', '三角肌'],
  ['shoulders', '肩部'],
  ['back', '背部'],
  ['cardiovascular system', '心肺/全身'],
  ['cardio', '心肺有氧'],
  ['neck', '颈部']
];

export function translateRawMuscleToZh(raw?: string): string {
  if (!raw) return '';
  const k = raw.trim().toLowerCase();
  for (const [en, zh] of RAW_MUSCLE_ZH_MAP) {
    if (k === en || k.includes(en)) return zh;
  }
  return raw;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchAndStrip(
  source: string,
  dictionary: Array<[string, string]>
): { remaining: string; matched: string[] } {
  let remaining = source;
  const matched: Array<{ pos: number; zh: string }> = [];

  for (const [en, zh] of dictionary) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(en)}(?=$|[^a-z0-9])`, 'i');
    const hit = remaining.match(pattern);
    if (hit && hit.index !== undefined) {
      const startIdx = hit.index + hit[1].length;
      matched.push({ pos: startIdx, zh });
      // 用等长空格占位，保持其余词的原始相对位置
      const blank = ' '.repeat(en.length);
      remaining = remaining.slice(0, startIdx) + blank + remaining.slice(startIdx + en.length);
    }
  }

  matched.sort((a, b) => a.pos - b.pos);
  return {
    remaining,
    matched: matched.map((m) => m.zh).filter(Boolean)
  };
}

function dedupeConsecutive(parts: string[]): string[] {
  const out: string[] = [];
  for (const p of parts) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    const prev = out[out.length - 1];
    if (prev && (prev === trimmed || prev.endsWith(trimmed))) continue;
    out.push(trimmed);
  }
  return out;
}

/**
 * 将英文动作名离线翻译为中文（保持器械 + 姿势/握法 + 核心动作的自然中文语序）
 */
export function translateExerciseNameToZh(rawName: string): string {
  const original = rawName.trim();
  if (!original) return '';
  // 如果本身已经含中文，直接返回
  if (/[\u4e00-\u9fa5]/.test(original)) return original;

  const normalized = original
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*\(\s*/g, ' (')
    .replace(/\s*\)\s*/g, ') ');

  // 1) 剥离括号备注并单独翻译
  const parenZh: string[] = [];
  let coreRaw = normalized
    .replace(/\(([^)]*)\)/g, (_, inner: string) => {
      const t = inner.trim();
      for (const [k, zh] of PARENTHETICAL_ZH) {
        if (t === k || t.includes(k)) {
          if (zh) parenZh.push(zh);
          return ' ';
        }
      }
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();

  // 2) 精确整词命中优先
  const exactKey = coreRaw.replace(/\s*-\s*/g, '-');
  if (EXACT_EXERCISE_ZH[exactKey]) {
    return parenZh.length > 0
      ? `${EXACT_EXERCISE_ZH[exactKey]}（${parenZh.join('、')}）`
      : EXACT_EXERCISE_ZH[exactKey];
  }
  const exactSpaced = coreRaw.replace(/-/g, ' ');
  if (EXACT_EXERCISE_ZH[exactSpaced]) {
    return parenZh.length > 0
      ? `${EXACT_EXERCISE_ZH[exactSpaced]}（${parenZh.join('、')}）`
      : EXACT_EXERCISE_ZH[exactSpaced];
  }

  // 3) 分层抽取：器械 -> 核心动作（最长词优先避免被拆散） -> 姿势/角度/握法修饰词
  coreRaw = coreRaw.replace(/\b(the|with|and|of|to|on|in|for|at|a)\b/g, ' ');

  const equipRes = matchAndStrip(coreRaw, EQUIPMENT_TOKENS);
  const actionRes = matchAndStrip(equipRes.remaining, CORE_ACTION_TOKENS);
  const modRes = matchAndStrip(actionRes.remaining, MODIFIER_TOKENS);

  // 中文语序：辅助/负重 + 器械 + 修饰词（站姿/上斜/窄距等）+ 核心动作
  const leadFlags: string[] = [];
  const otherEquip: string[] = [];
  for (const e of equipRes.matched) {
    if (e === '辅助' || e === '负重') leadFlags.push(e);
    else otherEquip.push(e);
  }

  const parts = dedupeConsecutive([
    ...leadFlags,
    ...otherEquip,
    ...modRes.matched,
    ...actionRes.matched
  ]);

  let zh = parts.join('');
  // 常见生硬拼接润色
  zh = zh
    .replace(/杠铃卧推凳/g, '杠铃')
    .replace(/哑铃卧推凳/g, '哑铃')
    .replace(/绳索绳索/g, '绳索')
    .replace(/固定器械器械/g, '固定器械')
    .replace(/上斜卧推凳/g, '上斜')
    .replace(/下斜卧推凳/g, '下斜')
    .replace(/侧向高位下拉/g, '高位下拉')
    .replace(/侧向上拉/g, '高位下拉')
    .replace(/前侧前置/g, '前置')
    .replace(/侧向侧平举/g, '侧平举')
    .replace(/后侧三角肌后束/g, '三角肌后束')
    .replace(/上斜上斜/g, '上斜')
    .replace(/下斜下斜/g, '下斜')
    .replace(/双杠双杠/g, '双杠')
    .replace(/宽距宽距/g, '宽距')
    .replace(/窄距窄距/g, '窄距')
    .replace(/反握反手引体向上/g, '反手引体向上')
    .replace(/直立直立划船/g, '直立划船')
    .replace(/卧推凳卧推/g, '卧推');

  if (!zh) {
    return original;
  }

  return parenZh.length > 0 ? `${zh}（${parenZh.join('、')}）` : zh;
}

/** 细分肌群检索同义别名表（搜简称/俗称都能秒出结果） */
const MUSCLE_SEARCH_ALIASES: Partial<Record<MuscleId, string>> = {
  upper_chest: '上胸 胸上束 锁骨胸 胸部 chest upper chest',
  chest: '胸 胸肌 胸大肌 中胸 下胸 chest pectorals',
  front_delts: '肩 三角肌 三角肌前束 前束 肩前束 front delt anterior',
  side_delts: '肩 三角肌 三角肌中束 中束 肩中束 侧平举 side delt lateral',
  rear_delts: '肩 三角肌 三角肌后束 后束 肩后束 面拉 rear delt posterior',
  rotator_cuff: '肩袖 外旋 冈下肌 小圆肌 护肩 rotator cuff',
  upper_traps: '斜方 斜方肌 上斜方 上斜方肌 耸肩 upper traps levator',
  mid_lower_traps: '斜方 斜方肌 中斜方 下斜方 中下斜方肌 middle lower traps',
  rhomboids: '菱形肌 中上背 上背 背 rhomboids upper back',
  lats: '背阔 背阔肌 倒三角 背 下拉 lats',
  lower_back: '下背 竖脊肌 腰背 核心 lower back spine erector',
  biceps: '手臂 肱二头肌 二头 弯举 biceps',
  brachialis: '手臂 肱肌 锤式 二头外侧 brachialis hammer',
  triceps: '手臂 肱三头肌 三头 下压 臂屈伸 triceps',
  forearms: '小臂 前臂 握力 腕 forearms wrist',
  abs: '腹 腹肌 腹直肌 马甲线 核心 卷腹 abs core',
  obliques: '腹斜肌 人鱼线 侧腹 核心 obliques',
  serratus: '前锯肌 鲨鱼线 胸侧 核心 serratus',
  glutes: '臀 臀肌 臀大肌 翘臀 glutes',
  hip_abductors: '臀中肌 臀小肌 髋外展 侧臀 abductors medius',
  quads: '腿 大腿前侧 股四头肌 深蹲 quads',
  hamstrings: '腿 大腿后侧 腘绳肌 后链 硬拉 hamstrings',
  adductors: '大腿内侧 内收肌 adductors',
  calves: '小腿 腓肠肌 比目鱼肌 提踵 calves'
};

/** 构建统一的中英文 + 同义别名检索索引 */
export function buildExerciseSearchText(params: {
  nameEn: string;
  nameZh: string;
  target: string;
  bodyPart: string;
  equipment: string;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
}): string {
  const tokens: string[] = [
    params.nameEn,
    params.nameZh,
    params.target,
    translateRawMuscleToZh(params.target),
    params.bodyPart,
    params.equipment,
    EQUIPMENT_ZH_LABELS[params.equipment.toUpperCase()] || ''
  ];

  // 为常见英文词补充中文简称别名
  const lowerEn = params.nameEn.toLowerCase();
  if (lowerEn.includes('pulldown') || lowerEn.includes('pull down')) {
    tokens.push('下拉 高位下拉');
  }
  if (lowerEn.includes('pull-up') || lowerEn.includes('pull up') || lowerEn.includes('chin')) {
    tokens.push('引体 引体向上');
  }
  if (lowerEn.includes('bench press')) tokens.push('卧推 平板卧推');
  if (lowerEn.includes('deadlift')) tokens.push('硬拉');
  if (lowerEn.includes('squat')) tokens.push('深蹲 蹲');
  if (lowerEn.includes('row')) tokens.push('划船');
  if (lowerEn.includes('fly')) tokens.push('飞鸟 夹胸');
  if (lowerEn.includes('raise')) tokens.push('平举 上举 举');
  if (lowerEn.includes('curl')) tokens.push('弯举');
  if (lowerEn.includes('shrug')) tokens.push('耸肩');
  if (lowerEn.includes('push-up') || lowerEn.includes('push up')) tokens.push('俯卧撑');
  if (lowerEn.includes('lunge')) tokens.push('箭步蹲 弓步蹲');
  if (lowerEn.includes('dip')) tokens.push('臂屈伸 双杠');
  if (lowerEn.includes('crunch')) tokens.push('卷腹 腹肌');
  if (lowerEn.includes('plank')) tokens.push('平板支撑');

  for (const m of [...params.primaryMuscles, ...params.secondaryMuscles]) {
    tokens.push(ANATOMY_MUSCLE_LABELS[m] || '');
    const alias = MUSCLE_SEARCH_ALIASES[m];
    if (alias) tokens.push(alias);
  }

  return tokens.filter(Boolean).join(' ').toLowerCase();
}
