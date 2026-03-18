import json


def generate_input_h(config):

    bus_cfg = config.get("busConfig", {})
    ports = config.get("inputPorts", [])

    lines = []

    # 1. 生成总线地址定义部分
    lines.append("// 读取数据总线上传输的输入口信号访问地址")

    addr_macro = bus_cfg.get("addrMacro", "INPUT_PORT_ADDR")
    addr_val = bus_cfg.get("addrValue", "0x4000")
    val_macro = bus_cfg.get("valMacro", "INPUT_PORT_08_15")
    val_invert = bus_cfg.get("valInvert", False)

    lines.append(f"#define {addr_macro:<23} {addr_val}  //IO状态地址")

    # 根据 valInvert 决定是否添加按位取反符号 '~'
    invert_str = "~" if val_invert else ""
    lines.append(
        f"#define {val_macro:<23} ({invert_str}(*((unsigned int *){addr_macro})))"
    )
    lines.append("")  # 空行

    # 2. 生成端口映射部分
    lines.append("// MKQ543-110CAN门控器-输入口/输出口硬件对应关系列表")

    for port in ports:
        if not port.get("isUsed", False):
            continue

        name = port.get("name")
        desc = port.get("description", "")
        map_type = port.get("mapType")
        hw_inv = port.get("hwInverted", False)

        if map_type == "gpio":
            pin = port.get("gpioPin")
            # 硬件反转为 true 时加 '!'，否则为了对齐留个空格
            prefix = "!" if hw_inv else " "
            macro_val = f"({prefix}GpioDataRegs.GPADAT.bit.GPIO{pin})"
            lines.append(f"#define {name:<23} {macro_val:<32} // {desc}")

        elif map_type == "bus":
            shift = port.get("bitShift", 0)
            if shift == 0:
                macro_val = f" {val_macro} & 0x0001"
            else:
                macro_val = f"({val_macro}>>{shift}) & 0x0001"
            lines.append(f"#define {name:<23} {macro_val:<32} // {desc}")

    return "\n".join(lines)


if __name__ == "__main__":
    with open(
        r"C:\Users\18796\Documents\code\doorgen\script\config.json",
        "r",
        encoding="utf-8",
    ) as f:
        config_json = json.load(f)

    # 执行并打印结果
    c_header_content = generate_input_h(config_json["inputConfig"])
    print(c_header_content)
