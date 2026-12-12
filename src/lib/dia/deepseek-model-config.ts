const DEEPSEEK_CHAN_REPO_CDN = 'https://cdn.jsdelivr.net/gh/YJackie-Li/DeepSeek-chan@main'

export const STAGE_WIDTH = 176
export const STAGE_HEIGHT = 204

export interface Live2DModelTransformTarget {
  x: number
  y: number
  scale: { set: (s: number) => void }
  internalModel?: {
    originalWidth?: number
    originalHeight?: number
  }
}

export function applyDeepSeekChanFraming(
  model: Live2DModelTransformTarget,
  framing: 'bust' | 'full',
): void {
  const origW = model.internalModel?.originalWidth || 3749
  if (framing === 'bust') {
    const scale = (STAGE_WIDTH / origW) * 1.32
    model.scale.set(scale)
    model.x = (STAGE_WIDTH - origW * scale) / 2
    model.y = -475 * scale
  } else {
    const scale = (STAGE_HEIGHT - 8) / 6850
    model.scale.set(scale)
    model.x = (STAGE_WIDTH - origW * scale) / 2
    model.y = -480 * scale
  }
}

export function buildDeepSeekChanModelSettings(customUrl: string) {
  if (customUrl) return customUrl
  return {
    url: `${DEEPSEEK_CHAN_REPO_CDN}/${encodeURIComponent('大肥鱼.model3.json')}`,
    Version: 3,
    FileReferences: {
      Moc: encodeURIComponent('大肥鱼.moc3'),
      Textures: [0, 1, 2, 3, 4].map((idx) => `${encodeURIComponent('大肥鱼.4096')}/texture_0${idx}.png`),
      Physics: encodeURIComponent('大肥鱼.physics3.json'),
      DisplayInfo: encodeURIComponent('大肥鱼.cdi3.json'),
      Expressions: [
        { Name: 'default', File: `Exp3/${encodeURIComponent('默认体型.exp3.json')}` },
        { Name: 'basin', File: `Exp3/${encodeURIComponent('钢盆.exp3.json')}` },
        { Name: 'heart', File: `Exp3/${encodeURIComponent('爱心眼.exp3.json')}` },
        { Name: 'blush', File: `Exp3/${encodeURIComponent('脸红.exp3.json')}` },
        { Name: 'pout', File: `Exp3/${encodeURIComponent('＞＜.exp3.json')}` },
        { Name: 'loading', File: `Exp3/${encodeURIComponent('加载.exp3.json')}` },
        { Name: 'glasses', File: `Exp3/${encodeURIComponent('黑框眼镜.exp3.json')}` },
        { Name: 'smug', File: `Exp3/${encodeURIComponent('屑屑眼.exp3.json')}` },
        { Name: 'dizzy', File: `Exp3/${encodeURIComponent('圈圈眼.exp3.json')}` },
      ],
      Motions: {
        Idle: [{ File: 'Animation/IDLE.motion3.json' }],
        Tap: [
          { File: `Animation/${encodeURIComponent('狗尾草切换出来.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('默认手切举手.motion3.json')}` },
          { File: `Animation/${encodeURIComponent('竖手指切出来动画.motion3.json')}` },
        ],
      },
    },
    Groups: [
      { Target: 'Parameter', Name: 'EyeBlink', Ids: ['ParamEyeROpen', 'ParamEyeLOpen'] },
      { Target: 'Parameter', Name: 'LipSync', Ids: [] },
    ],
  }
}
