import json
import os

try:
    from jinja2 import Template
except ImportError:
    print("请先安装 jinja2 库: pip install jinja2")
    exit(1)

# ==============================================================================
# 数据处理与渲染逻辑区
# ==============================================================================


def get_gpio_regs(pin):
    """根据引脚号获取对应的 GPIO 组和寄存器序号"""
    if pin <= 31:
        return "A", 1 if pin <= 15 else 2
    elif pin <= 63:
        return "B", 1 if pin <= 47 else 2
    else:
        return "C", 1 if pin <= 79 else 2


def generate_c_code(data, template_path="io_template.c.j2"):
    # 1. 读取外部 Jinja2 模板文件
    if not os.path.exists(template_path):
        return (
            f"错误: 找不到模板文件 '{template_path}'，请确保该文件与脚本在同一目录下。"
        )

    with open(template_path, "r", encoding="utf-8") as f:
        template_content = f.read()

    # 2. 解析 JSON 数据
    raw_ports = data.get("outputPorts", [])

    # 3. 丰富每个端口的数据字典，供 Jinja2 渲染使用
    processed_ports = []
    for p in raw_ports:
        # 虽然模板里有了 isUsed 判断，但在预处理时也可以直接过滤掉未使用的端口，提高渲染效率
        if not p.get("isUsed"):
            continue

        name = p["name"]
        pin = p["gpioPin"]
        group, mux_qsel = get_gpio_regs(pin)

        # 组装渲染所需的所有上下文变量
        port_context = {
            "name": name,
            "pin": pin,
            "desc": p.get("description", ""),
            "outType": p.get("outType", "normal"),
            "active_low": p.get("hwActiveLow", True),
            "signalSource": p.get("signalSource", "").strip(),
            "contextVarName": p.get(
                "contextVarName", ""
            ).strip(),  # 直接读取配置好的变量名
            "isUsed": p.get("isUsed", False),
            "group": group,
            "mux_qsel": mux_qsel,
            "is_o_port": name.startswith("O") and name[1:].isdigit(),
            "bitPosition": p.get("bitPosition", 0)
        }

        # 针对 O0-O6 的特殊变量
        if port_context["is_o_port"]:
            port_context["num"] = int(name[1:])
            port_context["num_str"] = f'{port_context["num"]:02d}'

        # 针对指示灯/继电器的条件变量 (处理 VMM 组合条件等特例)
        if not port_context["is_o_port"]:
            if name == "VMM":
                port_context["condition"] = (
                    "(drl->uFO3MosFail == 0) && (io->uFVMMCtrl == 1)"
                )
            else:
                port_context["condition"] = f"{port_context['contextVarName']} == 1"

        processed_ports.append(port_context)

    # 4. 加载模板并渲染出最终的 C 代码
    template = Template(template_content)
    return template.render(ports=processed_ports)


# ==============================================================================
# 演示执行区
# ==============================================================================


if __name__ == "__main__":
    with open(
        r"C:\Users\18796\Documents\code\doorgen\script\config2.json",
        "r",
        encoding="utf-8",
    ) as f:
        data = json.load(f).get("outputConfig", {})

    # 打印生成的代码
    output_c_code = generate_c_code(
        data,
        template_path=r"C:\Users\18796\Documents\code\doorgen\script\template_output.c.j2",
    )
    print(output_c_code)

    # 也可以取消下面的注释直接将生成的代码保存成 .c 文件
    # with open("f28x_output_generated.c", "w", encoding="utf-8") as f:
    #     f.write(output_c_code)
