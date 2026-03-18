import json

def generate_timrgen_h(config: dict) -> str:
    # 提取全局配置
    global_config = config.get("globalConfig", {"msToAdc": 16, "sToAdc": 16000})
    
    # 时基映射字典
    base_map = {
        'us':     {'array': 'iTusTimer',     'macro': 'TIMER_US_CNTR_NUM',        'update_func': 'TimeUpdateus'},
        '1ms':    {'array': 'iT1msTimer',    'macro': 'TIMER_1MS_CNTR_NUM',       'update_func': 'TimeUpdate1ms'},
        '10ms':   {'array': 'iT10msTimer',   'macro': 'TIMER_10MS_CNTR_NUM',      'update_func': 'TimeUpdate10ms'},
        '100ms':  {'array': 'iT100msTimer',  'macro': 'TIMER_100MS_COUNTER_NUM',  'update_func': 'Time100msUpdate'},
        '100ms2': {'array': 'iT100msTimer2', 'macro': 'TIMER_100MS_COUNTER2_NUM', 'update_func': 'Time100msUpdate2'}
    }
    
    capacities = config.get("capacities", {})
    timers = config.get("timers", {})

    lines = []
    
    # 1. & 2. & 3. 文件头与转换宏
    lines.append("/*==================================================================================================")
    lines.append("  自动生成的定时器头文件 - f28x_timrgen.h")
    lines.append("==================================================================================================*/")
    lines.append("#ifndef  __TIMRGEN_H__")
    lines.append("#define  __TIMRGEN_H__\n")
    
    lines.append("// 工程数值与定时器的转换关系设定")
    lines.append("#define CNVRT_MS_TO_T1MS(x)      (x/1)")
    lines.append("#define CNVRT_MS_TO_T10MS(x)     (x/10)")
    lines.append("#define CNVRT_MS_TO_T100MS(x)    (x/100)")
    lines.append("#define CNVRT_S_TO_T1MS(x)       (x*1000)")
    lines.append("#define CNVRT_S_TO_T10MS(x)      (x*100)")
    lines.append("#define CNVRT_S_TO_T100MS(x)     (x*10)")
    lines.append("#define CNVRT_MIN_TO_T100MS(x)   (x*600)")
    lines.append(f"#define DFLT_MS_TO_TADC          {global_config['msToAdc']}")
    lines.append(f"#define DFLT_S_TO_TADC           (unsigned int){global_config['sToAdc']}")
    lines.append("#define CNVRT_MS_TO_TUS(x)       (x*DFLT_MS_TO_TADC)")
    lines.append("#define CNVRT_S_TO_TUS(x)        (x*DFLT_S_TO_TADC)\n")

    # 4. 定时器宏定义
    for base, info in base_map.items():
        array_name = info['array']
        lines.append(f"//------------------------------{base}计数------------------------------//")
        group_timers = timers.get(base, [])
        active_timers = sorted([t for t in group_timers if t.get('isUsed')], key=lambda x: x['index'])
        for t in active_timers:
            name = t['name']
            index = t['index']
            desc = t.get('description', '')
            define_str = f"#define     {name.ljust(35)} {array_name}[{index}]"
            if desc: define_str += f" // {desc}"
            lines.append(define_str)
        lines.append("")

    # 5. 数组容量定义
    lines.append("//------------------------------数组容量定义------------------------------//")
    for base, info in base_map.items():
        lines.append(f"#define     {info['macro'].ljust(30)} {capacities.get(base, 0)}")
    lines.append("")

    # 6. 写入 TIMRGEN 结构体定义 (无冗余计数器)
    lines.append("/*--------------------------------------------------------------------------------------------------*/")
    lines.append("/* Define the structure of the TIMR.                                                               */")
    lines.append("/*--------------------------------------------------------------------------------------------------*/")
    lines.append("typedef struct { ")
    lines.append("    int             iRTDlyFrst;   // 延迟标志位")
    for base, info in base_map.items():
        lines.append(f"    int             {info['array']}[{info['macro']}];")
    lines.append("} TIMRGEN;\n")

    # 7. 生成 TIMR_DEFAULTS 初始化宏
    def generate_init_array(cap: int) -> str:
        if cap == 0: return "{}"
        items = ["-1"] * cap
        chunks = [",".join(items[i:i+10]) for i in range(0, len(items), 10)]
        return "{ " + ", \\\n        ".join(chunks) + " }"

    lines.append("//---------- Default Initializers for the TIMR ----------//")
    defaults_lines = []
    defaults_lines.append("#define TIMR_DEFAULTS  { \\")
    defaults_lines.append("    -1, \\") 
    
    keys = list(base_map.keys())
    for i, base in enumerate(keys):
        cap = capacities.get(base, 0)
        array_str = generate_init_array(cap)
        if i < len(keys) - 1:
            defaults_lines.append(f"    {array_str}, \\")
        else:
            defaults_lines.append(f"    {array_str}  \\")
            
    defaults_lines.append("}\n")
    lines.extend(defaults_lines)

    # 8. [新增] 写入定时器更新宏定义 (完全替代原有的 f28x_timer.c 函数)
    lines.append("/*==================================================================================================")
    lines.append("  定时器更新宏 (替代原有函数，直接在中断中调用提升效率)")
    lines.append("==================================================================================================*/")
    
    # 定义通用宏
    lines.append("#define TIME_UPDATE_ARRAY(tmr_ptr, array_name, max_num) \\")
    lines.append("    do { \\")
    lines.append("        unsigned int i; \\")
    lines.append("        for(i = 0; i < (max_num); i++) { \\")
    lines.append("            if((tmr_ptr)->array_name[i] > 0) { \\")
    lines.append("                (tmr_ptr)->array_name[i]--; \\")
    lines.append("            } \\")
    lines.append("        } \\")
    lines.append("    } while(0)\n")

    # 定义与原函数同名的专用宏
    for base, info in base_map.items():
        macro_name = info['update_func']
        array_name = info['array']
        max_macro = info['macro']
        
        # 保持与原函数签名类似的调用方式，如 TimeUpdateus(tmr)
        lines.append(f"#define {macro_name.ljust(20)}(tmr_ptr) TIME_UPDATE_ARRAY(tmr_ptr, {array_name}, {max_macro})")

    lines.append("\n#endif // __TIMRGEN_H__")
    lines.append("/*==================================================================================================")
    lines.append("    文件末尾")
    lines.append("==================================================================================================*/\n")

    return "\n".join(lines)

if __name__ == "__main__":
    with open(
        r"C:\Users\18796\Documents\code\doorgen\script\config2.json",
        "r",
        encoding="utf-8",
    ) as f:
        data = json.load(f).get("timerConfig", {})

    # 运行并打印结果
    c_header_content = generate_timrgen_h(data)
    print(c_header_content)