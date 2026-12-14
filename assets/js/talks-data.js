/**
 * 在这里填写每一场 Talk。
 * presenter、affiliation、bio、title、abstract、tags、video.driveUrl 都可以直接改。
 * video.driveUrl 支持 Google Drive 分享链接或 file id；video.tencentUrl 支持腾讯会议录制分享链接。
 * status: "past" 出现在往期分享；"upcoming" 出现在近期活动。
 */
export const talks = [
  {
    id: 'uniwam',
    status: 'past',
    sequence: '02',
    date: '2026-10-22',
    video: {
      tencentUrl: 'https://meeting.tencent.com/crm/l5GBa6Yg90'
    },
    photo: 'assets/images/speakers/song-wenxuan.jpg?v=413f733df502',
    zh: {
      coverTitle: 'UniWAM · 人机联合训练',
      slot: '第二场分享',
      type: '研究者分享',
      title: 'UniWAM: 揭开人机联合训练 Scaling Law',
      abstract: '从机器人基模的语义推理与世界生成，到大规模 Ego 数据和人机联合训练，再到科研如何开始与长期计划的构建，与宋文轩一起交流机器人基础模型的研究与实践。',
      time: '10 月 22 日 · 周四 19:00–20:00（北京时间）',
      presenter: '宋文轩',
      affiliation: '香港科技大学· 机器人与自主系统系博士二年级',
      bio: '宋文轩，现为香港科技大学机器人与自主系统系博士二年级学生，导师是李昊晶教授，研究方向为机器人基础模型。谷歌学术引用超 1400，曾获 AAAI 最佳论文奖、IROS ScaleInfra Workshop 最佳工具论文奖、ICRA 竞赛冠军、蚂蚁 InTech 奖学金 Future、中国具身智能学术新锐 20 人等荣誉。',
      topics: ['如何统一机器人基模的语义推理和世界生成', '如何有效利用大规模 Ego 数据', '人机联合训练带来怎样的 Scaling Law', '科研思路的分享与计划构建'],
      tags: ['机器人基础模型', 'Ego 数据', '人机联合训练', '科研规划']
    },
    'zh-Hant': {
      coverTitle: 'UniWAM · 人機聯合訓練',
      slot: '第二場分享',
      type: '研究者分享',
      title: 'UniWAM: 揭開人機聯合訓練 Scaling Law',
      abstract: '從機械人基模的語義推理與世界生成，到大規模 Ego 數據和人機聯合訓練，再到科研如何開始與長期計劃的構建，與宋文軒一起交流機械人基礎模型的研究與實踐。',
      time: '10 月 22 日 · 週四 19:00–20:00（香港／北京時間）',
      presenter: '宋文軒',
      affiliation: '香港科技大學 · 機械人與自主系統學系博士二年級',
      bio: '宋文軒，現為香港科技大學機械人與自主系統學系博士二年級學生，導師是李昊晶教授，研究方向為機械人基礎模型。Google Scholar 引用超 1400，曾獲 AAAI 最佳論文獎、IROS ScaleInfra Workshop 最佳工具論文獎、ICRA 競賽冠軍、螞蟻 InTech 獎學金 Future、中國具身智能學術新銳 20 人等榮譽。',
      topics: ['如何統一機械人基模的語義推理和世界生成', '如何有效利用大規模 Ego 數據', '人機聯合訓練帶來怎樣的 Scaling Law', '科研思路的分享與計劃構建'],
      tags: ['機械人基礎模型', 'Ego 數據', '人機聯合訓練', '科研規劃']
    },
    en: {
      coverTitle: 'UniWAM · Human–Robot Joint Training',
      slot: 'Talk 02',
      type: 'Research Talk',
      title: 'UniWAM: Uncovering Scaling Laws for Human–Robot Joint Training',
      abstract: 'Join Wenxuan Song for a discussion on semantic reasoning and world generation in robot foundation models, large-scale ego-centric data, human–robot joint training, and how to begin and plan a research journey.',
      time: 'Thu, Oct 22 · 19:00–20:00 (UTC+8)',
      presenter: 'Wenxuan Song',
      affiliation: 'HKUST · Second-year PhD student in Robotics and Autonomous Systems',
      bio: 'Wenxuan Song is a second-year PhD student in Robotics and Autonomous Systems at HKUST, advised by Prof. Haojing Li. His research focuses on robot foundation models. He has over 1,400 Google Scholar citations and has received an AAAI Best Paper Award, an IROS ScaleInfra Workshop Best Tool Paper Award, an ICRA competition championship, the Ant InTech Future Scholarship, and recognition among China’s 20 emerging scholars in embodied intelligence.',
      topics: ['Unifying semantic reasoning and world generation in robot foundation models', 'Making effective use of large-scale ego-centric data', 'Scaling laws in human–robot joint training', 'Sharing research approaches and building a research plan'],
      tags: ['Robot Foundation Models', 'Ego-centric Data', 'Human–Robot Joint Training', 'Research Planning']
    }
  },
  {
    id: 'affordance-learning',
    status: 'past',
    sequence: '01',
    date: '2026-09-10',
    video: {
      driveUrl: 'https://drive.google.com/file/d/1BtkepBw13QQHFHd23BqD6u7Z8BaFLk_u/view?usp=share_link'
    },
    zh: {
      slot: '首场分享',
      type: '研究者分享',
      title: 'From perception to action with affordance learning',
      abstract: 'Sailing 专注于面向操作的可供性（affordance for manipulation）与视觉-语言-动作（VLA）系统。本次分享从感知到行动，重点围绕可供性学习、主动感知与从 2D 到 4D 的 affordance flow，并结合 A4A、A2A、BridgeAct 等近期工作，介绍真实机器人操作中的研究问题与实践经验。',
      open: '面向全校开放',
      presenter: 'Sailing',
      affiliation: '中科院自动化所 NLPR · 清华大学准博士',
      bio: 'Sailing 是中国科学院自动化研究所（CASIA）模式识别国家重点实验室（NLPR）三年级硕士生，师从连文昭教授；同时也是罗格斯大学研究实习生、清华大学准博士生（incoming PhD）、腾讯 Robotics 具身基础模型实习生。研究方向包括机器人操作、灵巧操作与视觉-语言-动作（VLA），重点关注面向真实机器人系统的多模态感知与具身智能。',
      tags: ['视觉-语言-动作', '可供性学习', '灵巧操作', '主动感知']
      ,topics: ['面向真实机器人操作的可供性学习', '主动感知与从 2D 到 4D 的 affordance flow', 'A4A、A2A、BridgeAct 等工作的研究问题与实践经验']
    },
    'zh-Hant': {
      slot: '首場分享',
      type: '研究者分享',
      title: 'From perception to action with affordance learning',
      abstract: 'Sailing 專注於面向操作的可供性（affordance for manipulation）與視覺-語言-動作（VLA）系統。本次分享從感知到行動，重點圍繞可供性學習、主動感知與從 2D 到 4D 的 affordance flow，並結合 A4A、A2A、BridgeAct 等近期工作，介紹真實機械人操作中的研究問題與實踐經驗。',
      open: '面向全校開放',
      presenter: 'Sailing',
      affiliation: '中科院自動化所 NLPR · 清華大學準博士',
      bio: 'Sailing 是中國科學院自動化研究所（CASIA）模式識別國家重點實驗室（NLPR）三年級碩士生，師從連文昭教授；同時也是羅格斯大學研究實習生、清華大學準博士生（incoming PhD）、騰訊 Robotics 具身基礎模型實習生。研究方向包括機械人操作、靈巧操作與視覺-語言-動作（VLA），重點關注面向真實機械人系統的多模態感知與具身智能。',
      tags: ['視覺-語言-動作', '可供性學習', '靈巧操作', '主動感知'],
      topics: ['面向真實機械人操作的可供性學習', '主動感知與從 2D 到 4D 的 affordance flow', 'A4A、A2A、BridgeAct 等工作的研究問題與實踐經驗']
    },
    en: {
      slot: 'Opening Talk',
      type: 'Research Talk',
      title: 'From perception to action with affordance learning',
      abstract: 'Sailing works on affordance for manipulation and vision-language-action (VLA) systems. This talk connects perception to action for real-robot manipulation, focusing on affordance learning, active perception, and 2D-to-4D affordance flow, and drawing on recent work including A4A, A2A, and BridgeAct.',
      open: 'Open to campus',
      presenter: 'Sailing',
      affiliation: 'CASIA NLPR · Incoming PhD @ Tsinghua',
      bio: 'Sailing is a third-year Master\'s student at the National Laboratory of Pattern Recognition (NLPR), Institute of Automation, Chinese Academy of Sciences (CASIA), under the supervision of Prof. Wenzhao Lian. He is also a research intern at Rutgers University, an incoming PhD student at Tsinghua University, and a research intern at embodied foundation model in Tencent RoboticsX. His research interests include robot manipulation, dexterous manipulation, and vision-language-action (VLA), with a focus on multimodal perception and embodied intelligence for real-world robotic systems.',
      tags: ['VLA Systems', 'Affordance Learning', 'Dexterous Manipulation', 'Active Perception'],
      topics: ['Affordance learning for real-robot manipulation', 'Active perception and 2D-to-4D affordance flow', 'Research questions and practical lessons from A4A, A2A, and BridgeAct']
    }
  }
];

export function getTalkById(id) {
  return talks.find((talk) => talk.id === id) || null;
}

export function talksByStatus(status) {
  return talks.filter((talk) => talk.status === status);
}
