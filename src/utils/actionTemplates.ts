// 参数类型的枚举
export type ParamType = 'string' | 'number' | 'nodeArray' | 'flagArray' | 'textarea' | 'boolean' | 'timerSelect'

// 参数定义结构
export interface ParamDef {
  key: string
  label: string
  type: ParamType
  defaultValue?: any
  description?: string
}

// 动作模板结构
export interface ActionTemplate {
  typeId: string
  name: string
  params: ParamDef[]
  generateCode: (params: Record<string, any>) => string
}

// --- 预设的 C 语言动作模板库 ---
export const actionTemplates: ActionTemplate[] = [
  {
    typeId: 'rawCode',
    name: '原生 C 代码',
    params: [
      { key: 'code', label: 'C代码', type: 'textarea', defaultValue: '' }
    ],
    generateCode: (p) => p.code || '// 无代码'
  },
  {
    typeId: 'setFlag',
    name: '标志位赋值 (SetFlags)',
    params: [
      { key: 'flags', label: '标志位列表', type: 'flagArray', defaultValue: [] }
      // ,{ key: 'target', label: '目标变量', type: 'string', defaultValue: 'drl->uIOutputBuzzerLamp' },
      // { key: 'value', label: '设定值', type: 'number', defaultValue: 1 }
    ],
    generateCode: (p) => {
      const flags = p.flags || []
      if (flags.length === 0) return '// 请添加标志位'

      // 遍历数组，生成多行赋值语句
      return flags.map((f: any) => `${f.target} = ${f.value};`).join('\n')
    }
  },
  {
    typeId: 'outTimeSet',
    name: '定时翻转 (OutTimeSet)',
    params: [
      { key: 'timerVar', label: '定时器变量', type: 'timerSelect', defaultValue: '' },
      { key: 'timeUp', label: '阶段A时间', type: 'number', defaultValue: 5 },
      { key: 'timeDn', label: '阶段B时间', type: 'number', defaultValue: 5 },
      { key: 'nodes', label: '控制节点', type: 'nodeArray', defaultValue: [] }
    ],
    generateCode: (p) => {
      const nodes = p.nodes || []
      if (nodes.length === 0) return '// 请添加控制节点'

      let code = `OutNode_t nodes[${nodes.length}] = {\n`
      nodes.forEach((node: any) => {
        code += `    {(unsigned int *)&${node.target}, ${node.phaseA}, ${node.phaseB}},\n`
      })
      code += `};\n`
      code += `OutTimeSet(&${p.timerVar}, ${p.timeUp}, ${p.timeDn}, nodes, ${nodes.length});`
      return code
    }
  }
]

export const getTemplateById = (typeId: string) => actionTemplates.find(t => t.typeId === typeId)