import json

class RuleEngineCodeGen:
    def __init__(self, rule_config, macro_prefix="RULE"):
        """
        初始化代码生成器
        :param rule_config: JSON 解析后的字典 (对应 "ruleConfig" 层级)
        :param macro_prefix: 生成的宏定义前缀，默认为 RULE (生成 RULE_CHECK, RULE_ACT)
        """
        self.config = rule_config
        self.macro_prefix = macro_prefix
        
        # 建立 ID 到 Name 的映射，方便后续查找
        self.cond_map = {c["id"]: c["name"] for c in self.config.get("conditions", [])}
        self.act_map = {a["id"]: a["name"] for a in self.config.get("actions", [])}

    def generate(self):
        lines = []
        lines.append(self._generate_headers())
        lines.append(self._generate_conditions())
        lines.append(self._generate_actions())
        lines.append(self._generate_scenarios())
        return "\n".join(lines)

    def _generate_headers(self):
        return (
            '#include "f28x_inc/f28x_rule.h"\n'
            '#include "f28x_inc/f28x_context.h"\n'
            '#include "f28x_inc/f28x_io.h"\n\n'
            f'/* \n'
            f' * TODO: 请根据当前业务模块(如 Buzzer/Light/Door)的上下文环境，\n'
            f' * 在此处或头文件中定义 {self.macro_prefix}_CHECK 和 {self.macro_prefix}_ACT 宏。\n'
            f' */\n'
        )

    def _generate_conditions(self):
        lines = ["// --- 条件定义 (Conditions) ---"]
        for cond in self.config.get("conditions", []):
            lines.append(f'{self.macro_prefix}_CHECK({cond["name"]}, {cond["expression"]})')
        lines.append("")
        return "\n".join(lines)

    def _generate_actions(self):
        lines = ["// --- 动作定义 (Actions) ---"]
        for act in self.config.get("actions", []):
            template_id = act.get("templateId")
            params = act.get("params", {})
            name = act.get("name")
            
            # 根据不同的 templateId 路由到不同的生成逻辑
            if template_id == "rawCode":
                code_body = self._render_raw_code(params)
            elif template_id == "outTimeSet":
                code_body = self._render_out_time_set(params)
            else:
                code_body = f"    // 未知模板类型: {template_id}"

            lines.append(f'{self.macro_prefix}_ACT({name}, {{\n{code_body}\n}})')
        lines.append("")
        return "\n".join(lines)

    def _render_raw_code(self, params):
        code = params.get("code", "")
        # 处理换行缩进，使其在 C 代码中更美观
        return "    " + code.replace("\n", "\n    ")

    def _render_out_time_set(self, params):
        lines = []
        nodes = params.get("nodes", [])
        timer_var = params.get("timerVar", "NULL")
        time_up = params.get("timeUp", 0)
        time_dn = params.get("timeDn", 0)

        # 动态生成所有 node 配置
        if len(nodes) == 1:
            node = nodes[0]
            lines.append(f"    OutNode_t node = {{(unsigned int *)&{node['target']}, {node['phaseA']}, {node['phaseB']}}};")
            lines.append(f"    OutTimeSet(&{timer_var}, {time_up}, {time_dn}, &node, 1);")
        else:
            lines.append(f"    OutNode_t nodes[{len(nodes)}];")
            for i, node in enumerate(nodes):
                lines.append(f"    nodes[{i}].pTarget = (unsigned int *)&{node['target']};")
                lines.append(f"    nodes[{i}].phaseA = {node['phaseA']};")
                lines.append(f"    nodes[{i}].phaseB = {node['phaseB']};")
            lines.append(f"    OutTimeSet(&{timer_var}, {time_up}, {time_dn}, nodes, {len(nodes)});")
            
        return "\n".join(lines)

    def _generate_scenarios(self):
        lines = ["// --- 场景与规则集绑定 (Scenarios) ---"]
        for scene in self.config.get("scenarios", []):
            scene_name = scene["name"]
            scene_id = scene["id"]
            
            # 1. 生成规则数组
            lines.append(f"static Rule_t rules_{scene_id}[] = {{")
            rule_entries = []
            for r in scene.get("rules", []):
                cond_name = self.cond_map.get(r["conditionId"], "UNKNOWN_COND")
                act_name = self.act_map.get(r["actionId"], "UNKNOWN_ACT")
                rule_entries.append(f"    {{{cond_name}, {act_name}}}")
            lines.append(",\n".join(rule_entries))
            lines.append("};\n")

            # 2. 生成 RuleSet 结构体
            lines.append(f"static RuleSet_t {scene_name}RuleSet = {{")
            lines.append(f"    .rules = rules_{scene_id},")
            lines.append(f"    .size = sizeof(rules_{scene_id}) / sizeof(Rule_t)")
            lines.append("};\n")

            # 3. 生成主控制函数
            lines.append(f"void {scene_name}(Context_t *ctx)")
            lines.append("{")
            lines.append(f"    // 注意：这里的 check_ctx 和 act_ctx 赋值可能需要根据具体业务调整")
            lines.append(f"    {scene_name}RuleSet.check_ctx = ctx->drl;")
            lines.append(f"    {scene_name}RuleSet.act_ctx = &ctx;")
            lines.append(f"    RunStationEngine(&{scene_name}RuleSet);")
            lines.append("}\n")

        return "\n".join(lines)

# ================= 使用示例 =================
if __name__ == "__main__":
    with open(
        r"C:\Users\18796\Documents\code\doorgen\script\config2.json",
        "r",
        encoding="utf-8",
    ) as f:
        data = json.load(f).get("ruleConfig", {})

    # 你可以改变 macro_prefix，例如改成 "DOOR" 则生成 DOOR_CHECK
    generator = RuleEngineCodeGen(data, macro_prefix="RULE")
    c_source_code = generator.generate()
    
    print(c_source_code)