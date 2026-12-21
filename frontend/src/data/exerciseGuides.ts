import { MuscleGroup, MuscleId } from '../types/workout';

export const EXERCISES_DATASET_RAW_BASE =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main';
export const EXERCISES_DATASET_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main';
export const EXERCISES_DATASET_ATTRIBUTION =
  '图解与动作数据来源：hasaneyldrm/exercises-dataset（媒体版权归 © Gym visual 所有）';

export function buildDatasetImageUrl(mediaOrPath: string): string {
  const cleaned = mediaOrPath.replace(/^\/+/, '');
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
  if (cleaned.startsWith('images/')) return `${EXERCISES_DATASET_RAW_BASE}/${cleaned}`;
  return `${EXERCISES_DATASET_RAW_BASE}/images/${cleaned}.jpg`;
}

export function buildDatasetGifUrl(mediaOrPath: string): string {
  const cleaned = mediaOrPath.replace(/^\/+/, '');
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
  if (cleaned.startsWith('videos/')) return `${EXERCISES_DATASET_RAW_BASE}/${cleaned}`;
  return `${EXERCISES_DATASET_RAW_BASE}/videos/${cleaned}.gif`;
}

export interface BuiltInExerciseGuide {
  /** 已核验存在于 hasaneyldrm/exercises-dataset 仓库中的媒体 ID */
  verifiedMediaId?: string;
  /** 用于在完整 exercises.json 中自动精确匹配的英文候选名称 */
  englishMatchCandidates: string[];
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  instructions: string[];
  tips: string[];
}

/**
 * 16 个内置力量动作的精细解剖肌群映射、分步训练方法与注意事项。
 * 其中 4 个动作的 verifiedMediaId 直接来自 hasaneyldrm/exercises-dataset README 核验，
 * 其余动作可在「在线图库」中一键拉取 exercises.json 自动精准匹配。
 */
export const BUILT_IN_EXERCISE_GUIDES: Record<string, BuiltInExerciseGuide> = {
  杠铃平板卧推: {
    verifiedMediaId: '0025-EIeI8Vf',
    englishMatchCandidates: ['barbell bench press'],
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    instructions: [
      '仰卧在平板卧推凳上，双眼大致位于杠铃正下方，双脚稳稳踩实地面。',
      '收紧肩胛骨后缩下沉，胸椎微挺保持自然腰弓，双手略宽于肩全握杠铃。',
      '吸气核心绷紧，将杠铃平稳出杠至肩关节正上方锁定位置。',
      '大臂与躯干呈约 45°–60° 夹角，有控制地将杠铃下放轻触下胸乳头连线附近。',
      '脚下发力传导躯干，沿略向后上方的弧线推回起始点，呼气但不耸肩。'
    ],
    tips: [
      '避免肘部完全外展成 90°「T 字形」，以降低肩峰撞击风险。',
      '下放时手腕保持中立垂直地面，不要向后过度折腕。',
      '不要用胸口反弹借力；大重量组建议有保护者或使用护杠。',
      '全程保持臀部贴凳不离垫，避免过度借力起桥。'
    ]
  },
  上斜哑铃卧推: {
    englishMatchCandidates: ['dumbbell incline bench press'],
    primaryMuscles: ['upper_chest'],
    secondaryMuscles: ['chest', 'front_delts', 'triceps'],
    instructions: [
      '将训练凳调至 30° 左右上斜角，双手各持哑铃坐在凳上并置于大腿前侧。',
      '借大腿轻抬配合仰卧顺势将哑铃带到胸上方，双脚踩稳、肩胛后缩下沉。',
      '手腕中立，掌心斜向前方或正向前方，肘部略微内收于躯干前侧。',
      '控制离心用 2–3 秒将哑铃下放至上胸两侧，感受胸大肌锁骨部充分拉伸。',
      '沿微向内收的轨迹推起哑铃至上胸正上方，顶部留微屈肘保持张力。'
    ],
    tips: [
      '凳子角度不宜调超过 45°，否则三角肌前束会抢走过多发力。',
      '顶部不要用力碰撞哑铃，以免卸掉胸部持续张力。',
      '力竭后先将哑铃垂直贴胸、屈膝收腿后借力坐起放下，不要直接甩哑铃伤肩。'
    ]
  },
  龙门架绳索夹胸: {
    englishMatchCandidates: ['cable standing fly', 'cable chest fly', 'cable crossover'],
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    instructions: [
      '将两侧滑轮调整到肩高或略高于肩，双手握把向前迈出半步形成弓步站姿。',
      '挺胸沉肩，核心收紧，双臂微屈肘向两侧展开至胸肌产生明显牵拉感。',
      '呼气，想象用肘窝去环抱前方大树，将双手沿弧线聚拢于胸前正中。',
      '在双手靠近或微交叉处顶峰收缩 1 秒，充分挤压胸肌中缝。',
      '吸气缓慢控制回到起始位置，全程保持肘关节角度固定不变。'
    ],
    tips: [
      '不要把它做成「绳索推胸」——肘部角度一旦大幅屈伸，胸肌孤立刺激会大幅下降。',
      '身体不要前倾过度猛压，保持上背稳定避免耸肩代偿。',
      '选择可控的中轻重量，追求离心拉伸与顶峰收缩质量。'
    ]
  },
  上斜凳胸部支撑划船: {
    englishMatchCandidates: ['dumbbell incline row', 'chest supported dumbbell row'],
    primaryMuscles: ['rhomboids', 'mid_lower_traps', 'lats'],
    secondaryMuscles: ['rear_delts', 'upper_traps', 'biceps'],
    instructions: [
      '将哑铃凳调至 30°–45°，俯身将胸部贴稳靠垫，下巴微收保持颈椎中立。',
      '双手自然垂握哑铃，先让肩胛骨微向前展充分拉长中上背肌群。',
      '呼气启动时先沉肩、后缩肩胛，再带动手肘向髋部后上方拉起哑铃。',
      '在顶端挤压背部 1 秒，感受中下斜方肌、菱形肌和背阔肌收紧。',
      '吸气缓慢下放至手臂伸直，整个过程中胸口始终紧贴靠垫不离开。'
    ],
    tips: [
      '这是减少腰部代偿和纠正圆肩的黄金动作，切忌猛耸肩或甩动上身借力。',
      '如果想偏重背阔肌，肘部贴紧身体向腰侧拉；想偏重中上背和后束，肘部外展约 45°–60° 拉向肋骨两侧。',
      '手腕保持中立像「挂钩」一样拉动，避免小臂过度紧握抢发力。'
    ]
  },
  坐姿绳索划船: {
    englishMatchCandidates: ['cable seated row', 'seated cable row'],
    primaryMuscles: ['lats', 'rhomboids'],
    secondaryMuscles: ['mid_lower_traps', 'rear_delts', 'biceps', 'lower_back'],
    instructions: [
      '坐在器械上双脚蹬稳踏板，膝关节保持微屈不锁死，挺直胸椎坐稳。',
      '双手握住 V 把或宽把手，吸气让肩胛适度前送拉长背部肌肉。',
      '呼气，躯干保持竖直稳定，先回缩肩胛再将把手稳稳拉向肚脐附近。',
      '顶峰停顿 1 秒夹紧两侧肩胛骨，避免向后大幅仰身。',
      '有控制地沿原路送回把手，感受背阔肌充分延展。'
    ],
    tips: [
      '全程避免含胸驼背或靠前后大幅摇晃腰椎来甩大重量。',
      '时刻提醒自己「沉肩」，不要把耳朵耸向肩膀，以免上斜方肌过度代偿。',
      '拉到末端时肘尖顺势向后走，不要只用手臂把把手往胸口拽。'
    ]
  },
  单臂高位下拉: {
    englishMatchCandidates: ['cable one arm pulldown', 'one arm lat pulldown'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['mid_lower_traps', 'biceps', 'obliques'],
    instructions: [
      '在高位滑轮安装单手 D 型握把，侧坐或半跪在器械下方，另一只手扶住靠垫或髋部稳定躯干。',
      '手臂高举完全伸展，略微侧倾或保持脊柱中立，感受单侧背阔肌从腋下到腰侧的完整拉伸。',
      '呼气，先主动将同侧肩胛下压，再顺着肘部向下贴近体侧将把手拉至胸旁/腰侧。',
      '在底端收缩停顿 0.5–1 秒，可略微体会腋下后侧收紧。',
      '吸气缓慢放回高位，双侧分别完成相同组数和次数。'
    ],
    tips: [
      '非常推荐用来纠正左右背部发力或肩胛活动度不对称：弱侧先练，强侧只做与弱侧相同的次数。',
      '下拉时避免整个人往对侧大幅歪倒借力，核心保持抗侧屈稳定。',
      '拉到底端时手肘不要过度向后顶导致肩前侧前移（肱骨前倾）。'
    ]
  },
  引体向上: {
    verifiedMediaId: '0652-lBDjFxJ',
    englishMatchCandidates: ['pull-up', 'pull up'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['rhomboids', 'mid_lower_traps', 'biceps', 'forearms', 'abs'],
    instructions: [
      '正握单杠，握距略宽于肩，身体自然悬垂，双脚微交叉或并拢略收腹保持躯干稳定。',
      '启动第一步先主动「沉肩」（肩胛骨下压回缩），不要直接弯手臂。',
      '呼气将胸口主动拉向单杠方向，手肘朝向斜下方身体两侧推进。',
      '拉至下巴过杠或上胸接近单杠处短暂停顿，充分夹紧背部。',
      '吸气有控制地缓慢下降至手臂接近完全伸直，避免自由落体砸肩。'
    ],
    tips: [
      '避免仰头伸脖子凑过杠，或靠腿部大幅前后晃动甩上去。',
      '暂无法完成自重标准次数时，可用弹力带辅助或慢速离心下降过渡。',
      '保持微收核心（避免腰椎过度塌腰），能让力量更高效地传导至背部。'
    ]
  },
  站姿杠铃推举: {
    englishMatchCandidates: ['barbell standing overhead press', 'barbell overhead press', 'barbell military press'],
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'upper_traps', 'abs', 'serratus'],
    instructions: [
      '从卧推/深蹲架取杠于锁骨前侧，握距略宽于肩，手腕中立、前臂几乎垂直地面。',
      '双脚与肩同宽站稳，夹紧臀部并收紧核心，肋骨下沉避免顶腰。',
      '吸气后微微后仰头部让开轨迹，将杠铃垂直向上推举过头。',
      '杠铃越过头顶瞬间身体微向前探回，使杠铃精准落在耳后至肩关节正上方。',
      '控制下放回锁骨上方，再准备下一次重复。'
    ],
    tips: [
      '核心与臀部务必夹紧，出现严重塌腰反弓说明重量偏大或胸椎活动度不足。',
      '全程轨迹尽量贴近面部垂直上下，不要向斜前方弧形推出。',
      '如果肩前侧夹痛，可改用略窄握距或换做哑铃上斜/坐姿肩推。'
    ]
  },
  哑铃侧平举: {
    verifiedMediaId: '0334-DsgkuIt',
    englishMatchCandidates: ['dumbbell lateral raise'],
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['upper_traps'],
    instructions: [
      '双脚与肩同宽站立，躯干可极其轻微前倾约 5°–10°，双手持哑铃自然垂在身体两侧或大腿前侧。',
      '保持沉肩放松斜方肌，肘部保持微屈（约 15°–20°）。',
      '沿着「肩胛平面」（略向身体前方约 30°）向斜外上方抬起哑铃，想象用手肘带动而非手腕。',
      '抬至大臂接近与地面平行（略低于肩或齐肩）时停顿 0.5 秒。',
      '吸气慢速控制离心回落，留一点角度不完全贴腿放松以维持三角肌中束张力。'
    ],
    tips: [
      '避免做成「倒水」动作（大拇指朝下内旋抬起），这很容易挤占肩峰下间隙引发肩痛。',
      '不要用斜方肌耸肩或晃腰借力甩大重量；中轻重量控制节奏效果远好于甩大重量。',
      '可尝试靠墙或坐姿进行，能立刻减少躯干晃动借力。'
    ]
  },
  绳索面拉: {
    englishMatchCandidates: ['cable face pull', 'cable rear delt row (with rope)'],
    primaryMuscles: ['rear_delts', 'rotator_cuff'],
    secondaryMuscles: ['mid_lower_traps', 'rhomboids', 'biceps'],
    instructions: [
      '将龙门架滑轮调至额头或略高于眼睛的位置，装上双头绳索，双手对握（或拇指朝后握持）。',
      '后退 1–2 步拉直绳索，呈微屈膝站稳或弓步站姿，收紧核心不后仰。',
      '呼气时手肘向两侧打开抬高，将绳索两端分别拉向太阳穴/耳朵两侧，同时做肩关节外旋。',
      '在末端让前臂接近垂直地面、双手位于头部两侧，夹紧三角肌后束与上背 1–2 秒。',
      '吸气缓慢放回，感受肩胛骨自然向前打开拉伸。'
    ],
    tips: [
      '面拉重点在「后束 + 外旋肌群」而非拉大重量，宁轻勿重，保持头部不前探。',
      '确保手腕向后打开超过手肘平面，否则就变成了普通的绳索划船。',
      '非常适合放在推日热身或拉日收尾，帮助改善圆肩体态与保护肩关节。'
    ]
  },
  杠铃深蹲: {
    verifiedMediaId: '0043-qXTaZnJ',
    englishMatchCandidates: ['barbell full squat', 'barbell squat'],
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'adductors', 'lower_back', 'abs'],
    instructions: [
      '高杠置于斜方肌上束（或低杠置于三角肌后束），双手稳握，出杠站稳，双脚略宽于肩、脚尖微外展约 15°–30°。',
      '深吸一口气至腹腔做瓦式核心绷紧（肋骨下沉，腰背平直）。',
      '屈髋与屈膝同时启动，有控制地向下蹲，保持膝盖朝向与脚尖方向一致。',
      '尽量下蹲至大腿上表面与地面平行或略低（在骨盆不明显翻转/眨眼的前提下）。',
      '全脚掌发力蹬地，臀腿协同将身体垂直推起回到站姿后呼气。'
    ],
    tips: [
      '时刻注意防止膝盖内扣（Knee Valgus），起立时心里默念「脚外侧微推开地面」。',
      '脚后跟若总容易抬起，可能是踝背屈活动度受限，可脚跟垫小杠铃片或穿举重鞋。',
      '大重量务必使用深蹲架护杠，严禁低头看脚尖或弓背起立。'
    ]
  },
  '罗马尼亚硬拉 (RDL)': {
    englishMatchCandidates: ['barbell romanian deadlift'],
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back', 'lats', 'forearms', 'upper_traps'],
    instructions: [
      '站姿双手与肩同宽正握杠铃于大腿前侧，双脚与髋同宽，膝关节微屈并锁定这个微屈角度。',
      '沉肩收紧背阔肌（想象把杠铃轻轻往大腿方向「贴靠」），吸气收紧核心。',
      '臀部主动向后顶出（纯屈髋铰链），上身保持脊柱笔直向前俯下，杠铃紧贴大腿前侧滑向膝盖下方至小腿中上部。',
      '当臀部无法继续后移、腘绳肌产生强烈拉伸感时停止下放。',
      '臀肌发力前推髋部将身体拉回直立，顶部夹紧臀部但不刻意挺腰后仰。'
    ],
    tips: [
      'RDL 的核心是「屁股向后推」而不是「腰往下弯」；只要出现腰背拱起就立刻停止该深度。',
      '下放过程中杠铃一旦远离腿部前侧，腰椎承受的剪切力会急剧增大。',
      '握力提前力竭时可使用助力带，避免握力限制臀腿的渐进超负荷。'
    ]
  },
  坐姿腿屈伸: {
    englishMatchCandidates: ['lever leg extension', 'leg extension'],
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    instructions: [
      '调整靠背前后位置，使膝关节旋转轴与器械转轴大致对齐，小腿挡垫落在脚踝正上方。',
      '臀部贴紧椅背、双手紧握两侧把手稳住骨盆，脚尖保持中立朝前。',
      '呼气发力伸展膝关节，将重量沿弧线平稳抬升至双腿接近伸直。',
      '在顶端顶峰收缩 1 秒，充分感受大腿前侧股四头肌收紧。',
      '吸气以 2–3 秒控制离心缓慢下放，在底部不让配重片完全撞击复位。'
    ],
    tips: [
      '避免甩腿借力踢起配重，也不要在最高点用膝关节猛烈超伸锁死。',
      '臀部不要向上抬离座椅，否则会削弱股四头肌孤立负荷。',
      '若膝盖前侧有明显刺痛，可微调起始弯曲角度并减轻负荷测试无痛行程。'
    ]
  },
  杠铃弯举: {
    englishMatchCandidates: ['barbell curl'],
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['brachialis', 'forearms'],
    instructions: [
      '双脚与肩同宽站立，反握杠铃（掌心朝上），握距与肩同宽，手肘自然贴于身体两侧。',
      '沉肩挺胸，收紧臀部与核心锁定躯干，保持上臂垂直地面。',
      '呼气，仅靠肘关节屈曲将杠铃沿弧线弯举至胸前上方。',
      '在顶端挤紧肱二头肌 0.5–1 秒，手腕保持平直或轻微中立。',
      '吸气缓慢控制下放至接近伸直，全程不耸肩、不借腰部摆动。'
    ],
    tips: [
      '切忌借力甩腰（摆动身体）；若必须仰身才能举起，说明重量已超负荷。',
      '肘部不要大幅向前顶起（变成前束借力），也不要明显向后甩。',
      '若直杆导致手腕外侧不适，可以改用 EZ 曲杆替代。'
    ]
  },
  绳索下压: {
    englishMatchCandidates: ['cable pushdown', 'cable triceps pushdown'],
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['forearms'],
    instructions: [
      '在高位滑轮安装直杆、V 把或绳索，站姿面对器械，上身略微前倾约 10°。',
      '沉肩并将大臂稳稳夹贴躯干两侧，屈肘至把手大致位于胸口高度。',
      '呼气，固定大臂位置不动，仅靠伸展肘关节将把手向下压至手臂完全伸直。',
      '若使用绳索，底端可顺势向两侧轻微分开挤紧三头肌外侧头并停顿 0.5 秒。',
      '吸气有控制地缓慢放回至约 90°–110° 屈肘位置，保持持续张力。'
    ],
    tips: [
      '避免用体重往下「压」杠或耸肩借助胸/背力量完成动作。',
      '保持大臂不要随着下压前后大幅摆动。',
      '控制好上放节奏（下放 2 秒），能明显减少肘关节肌腱压力。'
    ]
  },
  悬垂举腿: {
    englishMatchCandidates: ['hanging leg raise'],
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques', 'forearms'],
    instructions: [
      '双手正握单杠略宽于肩，身体自然悬垂并略微沉肩收紧上背避免晃动。',
      '先做轻微骨盆后倾，收紧腹部核心稳定躯干。',
      '呼气时，主动卷曲骨盆带动大腿/双腿向上抬起（不是仅靠屈髋抬大腿），尽量让耻骨靠近胸口。',
      '在顶端略作停顿，感受腹直肌尤其是下腹部强烈收缩。',
      '吸气缓慢控制下放回悬垂位，避免身体像钟摆一样前后甩动。'
    ],
    tips: [
      '如果抬腿时只觉得大腿前侧酸而腹部没感觉，大概率没有完成「卷骨盆」，可先从屈膝卷腹抬腿练起。',
      '全程控制速度、不靠惯性甩腿；每组底端可短暂停稳再做下一次。',
      '若握力先撑不住，可使用吊带或改为罗马椅撑肘举腿。'
    ]
  }
};

/**
 * 将 exercises-dataset 的英文肌群名映射为精细 MuscleId
 * （无动作上下文时的基础映射）
 */
export function mapDatasetMuscleToIds(raw?: string | null): MuscleId[] {
  if (!raw) return [];
  const k = raw.trim().toLowerCase();
  if (k.includes('serratus')) return ['serratus'];
  if (k.includes('upper chest')) return ['upper_chest'];
  if (k.includes('pectoral') || k.includes('chest')) return ['chest'];
  if (k.includes('rotator cuff')) return ['rotator_cuff'];
  if (k.includes('rear delt') || k.includes('posterior delt')) return ['rear_delts'];
  if (k.includes('lateral delt') || k.includes('middle delt') || k.includes('side delt')) return ['side_delts'];
  if (k.includes('anterior delt') || k.includes('front delt')) return ['front_delts'];
  if (k.includes('delt') || k.includes('shoulder')) return ['front_delts', 'side_delts'];
  if (k.includes('levator')) return ['upper_traps'];
  if (k.includes('lower trap') || k.includes('middle trap') || k.includes('mid trap')) return ['mid_lower_traps'];
  if (k.includes('upper trap')) return ['upper_traps'];
  if (k.includes('trap')) return ['upper_traps', 'mid_lower_traps'];
  if (k.includes('rhomboid')) return ['rhomboids'];
  if (k.includes('lat')) return ['lats'];
  if (k.includes('upper back') || k === 'back') return ['rhomboids', 'mid_lower_traps'];
  if (k.includes('spine') || k.includes('lower back') || k.includes('erector')) return ['lower_back'];
  if (k.includes('brachialis')) return ['brachialis'];
  if (k.includes('bicep')) return ['biceps'];
  if (k.includes('tricep')) return ['triceps'];
  if (k.includes('forearm') || k.includes('wrist')) return ['forearms'];
  if (k.includes('oblique')) return ['obliques'];
  if (k.includes('abductor') || k.includes('gluteus medius') || k.includes('gluteus minimus')) return ['hip_abductors'];
  if (k.includes('ab') || k.includes('core') || k.includes('waist')) return ['abs'];
  if (k.includes('glute')) return ['glutes'];
  if (k.includes('quad')) return ['quads'];
  if (k.includes('hamstring')) return ['hamstrings'];
  if (k.includes('adductor')) return ['adductors'];
  if (k.includes('calve') || k.includes('calf') || k.includes('soleus') || k.includes('gastroc')) return ['calves'];
  return [];
}

/**
 * 结合英文动作名语义 + target + secondary_muscles 推断更精确的 24 项细分肌群。
 * 例如把泛化的 `delts` 精准拆分为 三角肌前束/中束/后束/肩袖，
 * 把泛化的 `traps` 拆分为 上斜方肌 / 中下斜方肌，把 `pectorals` + `incline` 拆分为 上胸。
 */
export function inferRefinedMuscles(
  target: string,
  secondaryRaw: string[],
  exerciseNameEn: string
): { primary: MuscleId[]; secondary: MuscleId[] } {
  const n = (exerciseNameEn || '').toLowerCase();
  const t = (target || '').toLowerCase();

  const primary = new Set<MuscleId>();
  const secondary = new Set<MuscleId>();

  const addPrim = (...ids: MuscleId[]) => ids.forEach((id) => primary.add(id));
  const addSec = (...ids: MuscleId[]) => ids.forEach((id) => secondary.add(id));

  // 1) 主目标肌群语义细分
  if (t.includes('pectoral') || t.includes('chest')) {
    if (n.includes('incline') || n.includes('low-to-high') || n.includes('low to high') || n.includes('reverse grip')) {
      addPrim('upper_chest');
      addSec('chest', 'front_delts');
    } else {
      addPrim('chest');
      if (n.includes('press') || n.includes('push-up') || n.includes('push up') || n.includes('dip')) {
        addSec('front_delts');
      }
    }
  } else if (t.includes('delt') || t.includes('shoulder')) {
    if (
      n.includes('external rotation') ||
      n.includes('internal rotation') ||
      n.includes('cuban') ||
      n.includes('rotator')
    ) {
      addPrim('rotator_cuff');
      addSec('rear_delts');
    } else if (n.includes('face pull')) {
      addPrim('rear_delts', 'rotator_cuff');
      addSec('mid_lower_traps', 'rhomboids');
    } else if (
      n.includes('rear') ||
      n.includes('posterior') ||
      n.includes('reverse fly') ||
      n.includes('reverse pec') ||
      n.includes('bent over') ||
      n.includes('bent-over') ||
      n.includes('prone')
    ) {
      addPrim('rear_delts');
      addSec('rhomboids', 'mid_lower_traps');
    } else if (n.includes('lateral raise') || n.includes('side raise') || n.includes('upright row')) {
      addPrim('side_delts');
      addSec('upper_traps');
    } else if (n.includes('front raise') || n.includes('anterior')) {
      addPrim('front_delts');
      addSec('upper_chest');
    } else if (n.includes('press') || n.includes('arnold') || n.includes('military') || n.includes('overhead')) {
      addPrim('front_delts', 'side_delts');
      addSec('triceps', 'upper_traps');
    } else {
      addPrim('front_delts', 'side_delts');
    }
  } else if (t.includes('trap') || t.includes('levator')) {
    if (n.includes('shrug') || n.includes('upright') || n.includes('neck') || t.includes('levator')) {
      addPrim('upper_traps');
    } else if (
      n.includes('y-raise') ||
      n.includes('y raise') ||
      n.includes('prone') ||
      n.includes('lower') ||
      n.includes('middle') ||
      n.includes('row') ||
      n.includes('retraction')
    ) {
      addPrim('mid_lower_traps');
      addSec('rhomboids');
    } else {
      addPrim('upper_traps', 'mid_lower_traps');
    }
  } else if (t.includes('upper back') || t.includes('rhomboid')) {
    if (n.includes('face pull')) {
      addPrim('rear_delts', 'rotator_cuff', 'mid_lower_traps');
    } else if (n.includes('row') || n.includes('pull apart') || n.includes('reverse fly') || n.includes('retract')) {
      addPrim('rhomboids', 'mid_lower_traps');
      if (n.includes('wide') || n.includes('high') || n.includes('rear')) addSec('rear_delts');
    } else if (n.includes('shrug')) {
      addPrim('upper_traps');
    } else {
      addPrim('rhomboids', 'mid_lower_traps');
    }
  } else if (t.includes('lat')) {
    addPrim('lats');
    if (n.includes('pull-up') || n.includes('pull up') || n.includes('pulldown') || n.includes('chin')) {
      addSec('mid_lower_traps', 'biceps');
    }
  } else if (t.includes('bicep')) {
    if (n.includes('hammer') || n.includes('reverse curl') || n.includes('zottman') || n.includes('neutral')) {
      addPrim('brachialis', 'biceps');
      addSec('forearms');
    } else {
      addPrim('biceps');
      addSec('brachialis');
    }
  } else if (t.includes('abductor')) {
    addPrim('hip_abductors');
    addSec('glutes');
  } else if (t.includes('serratus')) {
    addPrim('serratus');
    addSec('abs');
  } else {
    mapDatasetMuscleToIds(target).forEach((id) => primary.add(id));
  }

  // 动作名包含特殊强特征时的补充（如外旋/前锯/斜方）
  if (n.includes('push-up plus') || n.includes('push up plus') || n.includes('scapular push')) {
    addPrim('serratus');
  }
  if (n.includes('external rotation') && !primary.has('rotator_cuff')) {
    addPrim('rotator_cuff');
  }
  if (n.includes('hammer curl') && !primary.has('brachialis')) {
    addPrim('brachialis');
  }

  // 2) 协同肌群映射
  for (const s of secondaryRaw) {
    for (const id of mapDatasetMuscleToIds(s)) {
      if (!primary.has(id)) {
        secondary.add(id);
      }
    }
  }

  // 去重：确保同一肌群不出现在 primary + secondary 两处
  for (const id of primary) secondary.delete(id);

  return {
    primary: Array.from(primary),
    secondary: Array.from(secondary)
  };
}

export function mapDatasetBodyPartToGroup(bodyPart?: string | null): Exclude<MuscleGroup, 'ALL'> {
  const k = (bodyPart || '').trim().toLowerCase();
  if (k.includes('chest')) return 'CHEST';
  if (k.includes('back')) return 'BACK';
  if (k.includes('shoulder') || k.includes('neck')) return 'SHOULDERS';
  if (k.includes('leg') || k.includes('thigh') || k.includes('calf')) return 'LEGS';
  if (k.includes('arm')) return 'ARMS';
  if (k.includes('waist') || k.includes('core') || k.includes('ab')) return 'CORE';
  return 'CHEST';
}

export function mapDatasetEquipment(equipment?: string | null): string {
  const k = (equipment || '').trim().toLowerCase();
  if (k.includes('barbell') || k.includes('ez barbell') || k.includes('olympic')) return 'BARBELL';
  if (k.includes('dumbbell') || k.includes('kettlebell')) return 'DUMBBELL';
  if (k.includes('cable') || k.includes('rope')) return 'CABLE';
  if (k.includes('leverage') || k.includes('machine') || k.includes('smith') || k.includes('sled')) return 'MACHINE';
  return 'BODYWEIGHT';
}

export function getDefaultMusclesForGroup(
  group: Exclude<MuscleGroup, 'ALL'>
): { primary: MuscleId[]; secondary: MuscleId[] } {
  switch (group) {
    case 'CHEST':
      return { primary: ['chest'], secondary: ['front_delts', 'triceps'] };
    case 'BACK':
      return { primary: ['lats', 'rhomboids'], secondary: ['mid_lower_traps', 'biceps', 'rear_delts'] };
    case 'SHOULDERS':
      return { primary: ['front_delts', 'side_delts'], secondary: ['upper_traps', 'triceps'] };
    case 'LEGS':
      return { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'] };
    case 'ARMS':
      return { primary: ['biceps', 'triceps'], secondary: ['brachialis', 'forearms'] };
    case 'CORE':
      return { primary: ['abs'], secondary: ['obliques'] };
  }
}

export function getBuiltInGuidePatch(name: string) {
  const guide = BUILT_IN_EXERCISE_GUIDES[name];
  if (!guide) return null;
  return {
    datasetId: guide.verifiedMediaId,
    imageUrl: guide.verifiedMediaId ? buildDatasetImageUrl(guide.verifiedMediaId) : undefined,
    gifUrl: guide.verifiedMediaId ? buildDatasetGifUrl(guide.verifiedMediaId) : undefined,
    primaryMuscles: guide.primaryMuscles,
    secondaryMuscles: guide.secondaryMuscles,
    instructions: guide.instructions,
    tips: guide.tips,
    attribution: guide.verifiedMediaId ? EXERCISES_DATASET_ATTRIBUTION : undefined
  };
}
