import json
import os
from jinja2 import Template

def generate_c_code(data, template_path):
    # 1. 读取前端导出的 JSON 配置文件
    # 2. 过滤出启用的端口
    active_ports = [
        port for port in data.get("inputPorts", []) if port.get("isUsed", True)
    ]
    # 3. 组装模板需要的数据字典，加入默认值兜底
    template_data = {
        "useIoComposeStatus": data.get("useIoComposeStatus", True),
        "useSyncoInport": data.get("useSyncoInport", False),  # 【修改】简化为单一布尔值
        "addrConfig": data.get(
            "addrConfig",
            {"address": "0x4080", "enableFilter": True, "minAddr": 1, "maxAddr": 64},
        ),
        "busConfig": data.get("busConfig", {}),
        "inputPorts": active_ports,
    }

    if not os.path.exists(template_path):
            return (
                f"错误: 找不到模板文件 '{template_path}'，请确保该文件与脚本在同一目录下。"
            )

    with open(template_path, "r", encoding="utf-8") as f:
        template_content = f.read()
    # 4. 设置 Jinja2 环境并注册大写过滤器
    template = Template(template_content)

    rendered_code = template.render(template_data)

    return rendered_code


if __name__ == "__main__":
    json_file_path = r"C:\Users\18796\Documents\code\doorgen\script\config2.json"

    with open(json_file_path, "r", encoding="utf-8") as f:
        config_data = json.load(f)

    data = config_data.get("inputConfig", {})

    print(generate_c_code(data,r'C:\Users\18796\Documents\code\doorgen\script\template_input.c.j2'))
