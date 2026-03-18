import json


def generate_c_struct_dict(data):
    structs_list = data.get("structs", [])

    struct_dict = {}

    for struct_info in structs_list:
        type_name = struct_info.get("typeName")
        struct_desc = struct_info.get("description", "")
        members = struct_info.get("members", [])

        lines = []
        guard_macro = f"__{type_name}_H__"
        lines.append(f"#ifndef {guard_macro}")
        lines.append(f"#define {guard_macro}\n")
        if struct_desc:
            lines.append(f"// {struct_desc}")

        lines.append("typedef struct {")

        default_values = []  # 用于收集默认值

        for member in members:
            m_type = member.get("type")
            m_name = member.get("name")
            m_desc = member.get("description", "")
            m_default = member.get(
                "defaultValue", "0"
            )  # 获取默认值，如果没有则默认为"0"

            # 结构体成员定义
            member_line = f"    {m_type} {m_name};"
            if m_desc:
                member_line += f" // {m_desc}"
            lines.append(member_line)

            # 将该成员的默认值加入列表
            default_values.append(m_default)

        lines.append(f"}} {type_name};")

        # 拼接默认值宏定义
        if default_values:
            macro_name = f"{type_name}_DEFAULT"
            # 用逗号和空格连接所有默认值，并加上大括号
            macro_value = "{ " + ", ".join(default_values) + " }"
            lines.append(f"\n// {type_name} 默认值初始化宏")
            lines.append(f"#define {macro_name} {macro_value}")
        lines.append(f"#endif /* {guard_macro} */")
        # 存入字典
        struct_dict[type_name] = "\n".join(lines)

    return struct_dict


if __name__ == "__main__":
    with open(
        r"C:\Users\18796\Documents\code\doorgen\script\config.json",
        "r",
        encoding="utf-8",
    ) as f:
        data = json.load(f).get("contextConfig", {})

    # 运行并打印结果
    c_structs = generate_c_struct_dict(data)

    for key, struct_string in c_structs.items():
        print(f"--- 字典 Key: '{key}' ---")
        print(struct_string)
        print("\n")
